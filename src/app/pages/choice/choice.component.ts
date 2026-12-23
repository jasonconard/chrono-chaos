import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  signal,
} from "@angular/core";
import { Router } from "@angular/router";
import {
  Loadout,
  drawSet,
  loadLoadout,
  putWeapon,
  saveLoadout,
} from "../../game/loadout";
import { factsOf } from "../../game/weapon-facts";
import { WEAPON_NAMES } from "../../game/weapon-names";
import { OnlineService } from "../../net/online.service";
import { PadMenuDirective } from "../../shared/pad-menu.directive";
import { ARMS, WEAPONS } from "../../sim/armory";
import { CAST, CASTS, CastId } from "../../sim/cast";
import type { WeaponId } from "../../sim/weapon";

/** Le personnage, et les cinq armes de la carte. Enregistré à chaque appui. */
@Component({
  selector: "app-choice",
  imports: [PadMenuDirective],
  templateUrl: "./choice.component.html",
  styleUrl: "./choice.component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChoiceComponent {
  /** #/choix?retour=en-ligne : d'où l'on vient */
  readonly retour = input<string>();

  protected readonly tab = signal<"cast" | "arms">("cast");
  protected readonly loadout = signal(loadLoadout());
  /** La place du set que la prochaine arme remplira */
  protected readonly slot = signal(0);
  protected readonly casts = CASTS;
  protected readonly roles = CAST;
  protected readonly weapons = WEAPONS;
  protected readonly names = WEAPON_NAMES;
  protected readonly role = computed(() => {
    const { cast } = this.loadout();
    return cast && CAST[cast];
  });
  /** L'arme décrite : la dernière touchée */
  protected readonly weapon = signal(this.loadout().set[0]!);
  protected readonly bars = computed(() => {
    const { kind, power, pace, reach } = factsOf(ARMS[this.weapon()]);
    const list = [
      { name: "Puissance", value: power },
      { name: "Cadence", value: pace },
      { name: "Portée", value: reach },
    ];
    return { kind, list };
  });
  private readonly router = inject(Router);

  constructor() {
    // (venu du salon : les autres voient le choix, et la partie peut démarrer)
    const online = inject(OnlineService);
    online.choose(true);
    inject(DestroyRef).onDestroy(() => online.choose(false));
    effect(() => {
      if (online.lobby().step === "ready") {
        const queryParams = { mode: "en-ligne" };
        void this.router.navigate(["/jeu"], { queryParams });
      }
    });
  }

  protected pickCast(cast: CastId | null) {
    this.save({ ...this.loadout(), cast });
  }

  protected pickWeapon(id: WeaponId) {
    const { set } = this.loadout();
    this.save({ ...this.loadout(), set: putWeapon(set, this.slot(), id) });
    this.slot.set((this.slot() + 1) % set.length);
    this.weapon.set(id);
  }

  protected pickSlot(at: number) {
    this.slot.set(at);
    this.weapon.set(this.loadout().set[at]!);
  }

  protected shuffle() {
    this.save({ ...this.loadout(), set: drawSet(Math.random) });
    this.pickSlot(0);
  }

  protected back() {
    void this.router.navigate([
      this.retour() === "en-ligne" ? "/en-ligne" : "/",
    ]);
  }

  private save(loadout: Loadout) {
    this.loadout.set(loadout);
    saveLoadout(loadout);
  }
}
