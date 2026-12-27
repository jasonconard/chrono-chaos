import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from "@angular/core";
import { Router } from "@angular/router";
import { loadCreations, portraitOf } from "../../game/creations";
import { emblemFrom, emblemOf } from "../../game/emblem";
import { FEAT_CARDS } from "../../game/feat-cards";
import { clock } from "../../game/hud-state";
import { locks } from "../../game/ligue";
import { MODE_NAMES } from "../../game/match-rules";
import { myName, rename } from "../../game/my-name";
import {
  type Best,
  type Place,
  type Profile,
  editProfile,
  favourite,
  loadProfile,
  recordOf,
  titleOf,
} from "../../game/profile";
import { WEAPON_NAMES } from "../../game/weapon-names";
import { BackdropComponent } from "../../shared/backdrop.component";
import { FaceComponent } from "../../shared/face.component";
import { IconComponent } from "../../shared/icon.component";
import { LiveCastComponent } from "../../shared/live-cast.component";
import { PadMenuDirective } from "../../shared/pad-menu.directive";
import { FEATS, type FeatId, featName } from "../../sim/feats";
import { HORDE_MAPS, MAPS, MAP_IDS } from "../../sim/maps";
import type { WeaponId } from "../../sim/weapon";
import type { GameMode } from "../../sim/world";
import { CastListComponent } from "../arcade/cast-list.component";

const TABS = [
  { id: "me", name: "Moi" },
  { id: "feats", name: "Succès" },
  { id: "records", name: "Records" },
] as const;
type Tab = (typeof TABS)[number]["id"];

const MODES = Object.keys(MODE_NAMES) as GameMode[];

const number = (n: number) => n.toLocaleString("fr-FR");

const count = (n: number, word: string) =>
  `${number(n)} ${word}${n > 1 ? "s" : ""}`;

/** 5 h 20, ou 12 min */
export function duration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  return hours
    ? `${number(hours)} h ${String(minutes % 60).padStart(2, "0")}`
    : `${minutes} min`;
}

/** Une colonne des records ; tous les modes n'ont pas les mêmes */
interface Column {
  readonly name: string;
  readonly of: (best: Best) => string;
}

const WINS: Column = { name: "Victoires", of: ({ wins }) => number(wins) };
const KILLS: Column = { name: "Victimes", of: ({ kills }) => number(kills) };
const STREAK: Column = { name: "Série", of: ({ streak }) => number(streak) };
const HELD: Column = { name: "Tenu", of: ({ held = 0 }) => clock(held) };
const WAVE: Column = { name: "Vague", of: ({ wave = 0 }) => number(wave) };

const columnsOf = (mode: GameMode): readonly Column[] =>
  mode === "horde"
    ? // (elle finit toujours par gagner)
      [WAVE, KILLS, STREAK]
    : mode === "survival" || mode === "countdown"
      ? [WINS, KILLS, STREAK, HELD]
      : [WINS, KILLS, STREAK];

/** La fiche du joueur : sa carte et ses chiffres, ses succès, ses records */
@Component({
  selector: "app-profile",
  imports: [
    BackdropComponent,
    CastListComponent,
    FaceComponent,
    IconComponent,
    LiveCastComponent,
    PadMenuDirective,
  ],
  templateUrl: "./profile.component.html",
  styleUrl: "./profile.component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProfileComponent {
  protected readonly profile = signal(loadProfile());
  protected readonly tabs = TABS;
  protected readonly tab = signal<Tab>("me");
  /** Ce qu'on change sur sa carte */
  protected readonly picking = signal<"emblem" | "title" | null>(null);
  protected readonly naming = signal(false);

  protected readonly name = signal(myName());
  protected readonly emblem = computed(() => emblemOf(this.profile()));
  protected readonly image = computed(() => {
    const { cast, made } = this.emblem();
    return portraitOf(cast, made);
  });
  protected readonly title = computed(() => titleOf(this.profile()));
  protected readonly creations = loadCreations();
  protected readonly locked = locks();
  protected readonly featName = featName;

  protected readonly figures = computed(() => {
    const { games, wins, kills, time } = this.profile();
    return [
      { name: "Parties", value: number(games) },
      { name: "Victoires", value: number(wins) },
      { name: "Victimes", value: number(kills) },
      { name: "Temps de jeu", value: duration(time) },
    ];
  });
  protected readonly friend = computed(() => {
    const top = favourite(this.profile().casts, (id) => !!emblemFrom(id));
    return top && { ...emblemFrom(top.id)!, about: count(top.count, "partie") };
  });
  protected readonly arm = computed(() => {
    const top = favourite(this.profile().arms, (id) => id in WEAPON_NAMES);
    return (
      top && {
        name: WEAPON_NAMES[top.id as WeaponId],
        image: `assets/menu/arms/${top.id}.webp`,
        about: count(top.count, "victime"),
      }
    );
  });

  protected readonly feats = computed(() => {
    const { feats } = this.profile();
    return FEATS.flatMap(({ id, name }) => {
      if (id === "extra") {
        return [];
      }
      const { icon, hint } = FEAT_CARDS[id]!;
      return { id, name, icon, hint, times: feats[id] ?? 0 };
    });
  });
  protected readonly won = computed(() =>
    this.feats().filter(({ times }) => times > 0),
  );

  protected readonly modes = MODES.map((id) => ({ id, name: MODE_NAMES[id] }));
  protected readonly mode = signal<GameMode>("solo");
  protected readonly columns = computed(() => columnsOf(this.mode()));
  protected readonly rows = computed(() => {
    const [profile, mode] = [this.profile(), this.mode()];
    const maps = mode === "horde" ? HORDE_MAPS : MAP_IDS;
    const row = (place: Place, name: string) => {
      const best = recordOf(profile, mode, place);
      const cells = this.columns().map(({ of }) => (best ? of(best) : "–"));
      return { place, name, cells, empty: !best };
    };
    return [
      ...maps.map((id) => row(id, MAPS[id].name)),
      row("own", "Cartes créées"),
    ];
  });
  private readonly field = viewChild<ElementRef<HTMLInputElement>>("field");
  private readonly router = inject(Router);

  constructor() {
    // (prêt à taper dès qu'il s'ouvre)
    effect(() => this.field()?.nativeElement.focus());
  }

  protected open(tab: Tab) {
    this.picking.set(null);
    this.naming.set(false);
    this.tab.set(tab);
  }

  /** L1 et R1 : l'onglet d'à côté */
  protected turn(by: 1 | -1) {
    const next = TABS[TABS.findIndex(({ id }) => id === this.tab()) + by];
    if (next) {
      this.open(next.id);
    }
  }

  protected back() {
    if (this.naming()) {
      this.naming.set(false);
    } else if (this.picking()) {
      this.picking.set(null);
    } else {
      void this.router.navigate(["/"]);
    }
  }

  protected type(event: Event) {
    rename((event.target as HTMLInputElement).value);
    this.name.set(myName());
  }

  protected wear(emblem: string) {
    if (!this.locked.has(emblem)) {
      this.edit((from) => ({ ...from, emblem }));
    }
  }

  protected call(title: FeatId | null) {
    this.edit((from) => ({ ...from, title: title ?? undefined }));
  }

  private edit(change: (from: Profile) => Profile) {
    this.profile.set(editProfile(change));
    this.picking.set(null);
  }
}
