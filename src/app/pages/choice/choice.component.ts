import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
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
import { FaceComponent } from "../../shared/face.component";
import { IconComponent } from "../../shared/icon.component";
import { PadMenuDirective } from "../../shared/pad-menu.directive";
import { ARMS, WEAPONS } from "../../sim/armory";
import { CAST, CASTS, CastId } from "../../sim/cast";
import { MAPS, MAP_IDS, MapId } from "../../sim/maps";
import type { WeaponId } from "../../sim/weapon";

/** Le personnage, et les cinq armes de la carte. Enregistré à chaque appui. */
@Component({
  selector: "app-choice",
  imports: [FaceComponent, IconComponent, PadMenuDirective],
  templateUrl: "./choice.component.html",
  styleUrl: "./choice.component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChoiceComponent {
  /** #/choix?retour=en-ligne ou jeu : d'où l'on vient */
  readonly retour = input<string>();

  protected readonly tab = signal<"cast" | "arms" | "map">("cast");
  protected readonly loadout = signal(loadLoadout());
  /** La place du set que la prochaine arme remplira */
  protected readonly slot = signal(0);
  protected readonly casts = CASTS;
  protected readonly roles = CAST;
  protected readonly weapons = WEAPONS;
  protected readonly names = WEAPON_NAMES;
  protected readonly maps = MAPS;
  protected readonly mapIds = MAP_IDS;
  /** Un invité joue sur la carte de l'hôte */
  protected readonly guest: boolean;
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
    const lobby = online.lobby();
    this.guest = lobby.step === "lobby" && !lobby.host;
    online.choose(true);
    inject(DestroyRef).onDestroy(() => online.choose(false));
    // (le personnage choisi peut être tout en bas de la liste)
    const page = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterNextRender(() =>
      page
        .querySelector(".cast [aria-pressed=true]")
        ?.scrollIntoView?.({ block: "center" }),
    );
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

  protected pickMap(map: MapId | null) {
    this.save({ ...this.loadout(), map });
  }

  protected pickSlot(at: number) {
    this.slot.set(at);
    this.weapon.set(this.loadout().set[at]!);
  }

  protected shuffle() {
    this.save({ ...this.loadout(), set: drawSet(Math.random) });
    this.pickSlot(0);
  }

  /** Venu de la fin d'une partie : la suivante, avec ce choix */
  protected play() {
    void this.router.navigate(["/jeu"]);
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
