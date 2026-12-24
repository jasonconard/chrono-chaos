import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  signal,
} from "@angular/core";
import { Router, RouterLink } from "@angular/router";
import { fitSet, loadLoadout, saveLoadout } from "../../game/loadout";
import {
  MODE_NAMES,
  inMode,
  loadRules,
  saveRules,
} from "../../game/match-rules";
import { BackdropComponent } from "../../shared/backdrop.component";
import { IconComponent } from "../../shared/icon.component";
import { goImmersive } from "../../shared/immersive";
import { PadMenuDirective } from "../../shared/pad-menu.directive";
import { PortalComponent, SHIFT_MS } from "../../shared/portal.component";
import { PwaInstallService } from "../../shared/pwa-install.service";
import { UiFeel } from "../../shared/ui-feel";
import { CASTS } from "../../sim/cast";
import { HORDE_MAPS, MAPS, MAP_IDS, MapId, mostBots } from "../../sim/maps";

/** Le temps de regarder une carte, avant que l'horloge n'en change */
const STAY_MS = 8000;

@Component({
  selector: "app-title",
  imports: [
    BackdropComponent,
    IconComponent,
    PadMenuDirective,
    PortalComponent,
    RouterLink,
  ],
  templateUrl: "./title.component.html",
  styleUrl: "./title.component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TitleComponent {
  protected readonly pwa = inject(PwaInstallService);
  private readonly loadout = loadLoadout();
  protected readonly mode = MODE_NAMES[loadRules().mode];
  protected readonly map = this.loadout.map
    ? MAPS[this.loadout.map].name
    : "au hasard";
  protected readonly count = CASTS.length;
  protected readonly maps = MAPS;
  protected readonly ids = MAP_IDS;
  /** La carte dans l'horloge, et celle qui la remplace pendant le parasite */
  protected readonly shown = signal<MapId>(this.loadout.map ?? MAP_IDS[0]!);
  protected readonly next = signal<MapId | null>(null);
  private readonly router = inject(Router);
  private readonly feel = inject(UiFeel);
  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    document.addEventListener("visibilitychange", this.onSeen);
    inject(DestroyRef).onDestroy(() => {
      document.removeEventListener("visibilitychange", this.onSeen);
      clearTimeout(this.timer);
    });
    this.onSeen();
  }

  protected play(mode?: string) {
    void goImmersive();
    void this.router.navigate(["/jeu"], { queryParams: { mode } });
  }

  /** Prépare une partie dans la carte de l'horloge */
  protected visit() {
    const map = this.shown();
    const loadout = loadLoadout();
    saveLoadout({ ...loadout, map, set: fitSet(loadout.set, map) });
    const saved = loadRules();
    // (la horde n'est pas partout)
    const lost = saved.mode === "horde" && !HORDE_MAPS.includes(map);
    const rules = lost ? inMode(saved, "solo") : saved;
    const bots = Math.min(rules.bots, mostBots(map));
    if (lost || bots < rules.bots) {
      saveRules({ ...rules, bots });
    }
    const queryParams = { etape: "regles" };
    void this.router.navigate(["/arcade"], { queryParams });
  }

  /** Page cachée, l'horloge attend */
  private readonly onSeen = () => {
    clearTimeout(this.timer);
    this.next.set(null);
    if (!document.hidden) {
      this.stay();
    }
  };

  private stay() {
    const at = MAP_IDS.indexOf(this.shown());
    const next = MAP_IDS[(at + 1) % MAP_IDS.length]!;
    // (déjà là quand l'horloge s'emballe)
    new Image().src = `assets/menu/maps/${next}.webp`;
    this.timer = setTimeout(() => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        this.arrive(next);
      } else {
        this.next.set(next);
        this.feel.buzz("glitch");
        this.timer = setTimeout(() => this.arrive(next), SHIFT_MS);
      }
    }, STAY_MS);
  }

  private arrive(map: MapId) {
    this.shown.set(map);
    this.next.set(null);
    this.stay();
  }
}
