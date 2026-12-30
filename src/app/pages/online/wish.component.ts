import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  linkedSignal,
  output,
} from "@angular/core";
import { MODE_NAMES } from "../../game/match-rules";
import { MODES, type Wish, withMap, withMode } from "../../game/wish";
import { IconComponent } from "../../shared/icon.component";
import { MAPS, MAP_IDS } from "../../sim/maps";

const NOTHING: Wish = { map: null, mode: null };

/** Un invité dit à l'hôte ce qu'il aimerait jouer : une carte, un mode, ou les deux */
@Component({
  selector: "app-wish",
  imports: [IconComponent],
  templateUrl: "./wish.component.html",
  styleUrl: "./wish.component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WishComponent {
  /** L'envie déjà proposée */
  readonly from = input<Wish | null>(null);
  /** Nulle : ne rien proposer */
  readonly proposed = output<Wish | null>();
  readonly closed = output<void>();
  protected readonly maps = [...MAP_IDS, null].map((id) => ({
    id,
    name: id ? MAPS[id].name : "Peu importe",
    era: id ? MAPS[id].era : "L’hôte choisit",
  }));
  protected readonly modes = [...MODES, null].map((id) => {
    const name = id ? MODE_NAMES[id] : "Peu importe";
    // (« Protection rapprochée » : trop long pour un téléphone)
    const cut = id === "escort" ? name.indexOf(" ") : name.length;
    return { id, name: name.slice(0, cut), rest: name.slice(cut) };
  });
  // (le salon se redit souvent : le choix en cours n'y perd rien)
  private readonly first = computed(() => this.from() ?? NOTHING, {
    equal: (a, b) => a.map === b.map && a.mode === b.mode,
  });
  protected readonly wish = linkedSignal(() => this.first());
  protected readonly empty = computed(
    () => this.wish().map === null && this.wish().mode === null,
  );

  protected pickMap(id: Wish["map"]) {
    this.wish.update((wish) => withMap(wish, id));
  }

  protected pickMode(id: Wish["mode"]) {
    this.wish.update((wish) => withMode(wish, id));
  }
}
