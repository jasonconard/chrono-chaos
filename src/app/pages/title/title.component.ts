import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Injector,
  inject,
  signal,
} from "@angular/core";
import { Router, RouterLink } from "@angular/router";
import { allows } from "../../game/craft-modes";
import { emblemOf } from "../../game/emblem";
import { loadProfile } from "../../game/profile";
import { fitSet, loadLoadout, saveLoadout } from "../../game/loadout";
import {
  MODE_NAMES,
  inMode,
  loadRules,
  saveRules,
} from "../../game/match-rules";
import { BackdropComponent } from "../../shared/backdrop.component";
import { FaceComponent } from "../../shared/face.component";
import { IconComponent } from "../../shared/icon.component";
import { goImmersive } from "../../shared/immersive";
import { PadMenuDirective } from "../../shared/pad-menu.directive";
import { PortalComponent, SHIFT_MS } from "../../shared/portal.component";
import { PwaInstallService } from "../../shared/pwa-install.service";
import { VERSION_NAME } from "../../shared/release-notes";
import { UiFeel } from "../../shared/ui-feel";
import { CASTS } from "../../sim/cast";
import { hasHeadset, wearsHeadset } from "../../vr/support";
import { HORDE_MAPS, MAPS, MAP_IDS, MapId, mostBots } from "../../sim/maps";

/** Le temps de regarder une carte, avant que l'horloge n'en change */
const STAY_MS = 8000;

@Component({
  selector: "app-title",
  imports: [
    BackdropComponent,
    FaceComponent,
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
  /** Le visage de sa carte de joueur, ouvre son profil */
  protected readonly me = emblemOf(loadProfile());
  protected readonly pwa = inject(PwaInstallService);
  private readonly loadout = loadLoadout();
  private readonly rules = loadRules();
  protected readonly mode = MODE_NAMES[this.rules.mode];
  /** La carte de l'appareil choisie, si elle est encore là et permet ce mode */
  private readonly mine = this.loadout.mine
    ? this.findMine(this.loadout.mine).catch(() => null)
    : null;
  /** (sans nom, le temps de la retrouver) */
  protected readonly map = signal(this.mine ? "…" : this.official());
  /** Dans le navigateur d'un casque */
  protected readonly worn = signal(false);
  protected readonly count = CASTS.length;
  protected readonly version = VERSION_NAME;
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
    if (wearsHeadset()) {
      void hasHeadset().then((found) => this.worn.set(found));
    }
    void this.mine?.then((map) => this.map.set(map?.name ?? this.official()));
  }

  protected async play() {
    void goImmersive();
    if (this.loadout.invented) {
      const queryParams = { inventee: "oui" };
      void this.router.navigate(["/jeu"], { queryParams });
      return;
    }
    const mine = this.mine && (await this.mine);
    if (mine) {
      const queryParams = { carte: mine.id };
      void this.router.navigate(["/jeu"], { queryParams });
    } else {
      void this.router.navigate(["/jeu"]);
    }
  }

  /** Prépare une partie dans la carte de l'horloge */
  protected visit() {
    const map = this.shown();
    const loadout = loadLoadout();
    const set = fitSet(loadout.set, map);
    saveLoadout({ ...loadout, ...{ map, set, mine: null, invented: false } });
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

  private official() {
    const { map, invented } = this.loadout;
    return invented ? "carte inventée" : map ? MAPS[map].name : "au hasard";
  }

  private async findMine(id: string) {
    const injector = inject(Injector);
    // (téléchargé seulement si l'on a choisi une de ses cartes)
    const { SHELF } = await import("../../game/map-shelf");
    const map = await injector.get(SHELF).find(id);
    return allows(map, this.rules.mode) ? map : null;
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
    const at = MAP_IDS.findIndex((id) => id === this.shown());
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
