import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { Router, RouterLink } from "@angular/router";
import { clock } from "../../game/hud-state";
import { isAdvisedSet } from "../../game/loadout";
import { myName, rename } from "../../game/my-name";
import type { Wish } from "../../game/wish";
import { MODE_NAMES, sidesOf, summary } from "../../game/match-rules";
import { CODE_LENGTH, cleanCode } from "../../net/code";
import { SEATS } from "../../net/config";
import { KeeperService } from "../../net/keeper.service";
import { OnlineService } from "../../net/online.service";
import { BackdropComponent } from "../../shared/backdrop.component";
import { FaceComponent } from "../../shared/face.component";
import { IconComponent, IconName } from "../../shared/icon.component";
import { goImmersive } from "../../shared/immersive";
import { KeepMapComponent } from "../../shared/keep-map.component";
import { PadMenuDirective } from "../../shared/pad-menu.directive";
import { share } from "../../shared/share";
import { HandicapBadgeComponent } from "../../shared/handicap-badge.component";
import { featName } from "../../sim/feats";
import { CAST } from "../../sim/cast";
import { MAPS } from "../../sim/maps";
import { sided } from "../../sim/quests";
import { WishComponent } from "./wish.component";

const TROUBLES = {
  taken: "Ce code est déjà pris. Réessayez.",
  full: "Ce groupe est complet : quatre joueurs au plus.",
  nobody: "Aucune partie avec ce code. Vérifiez-le auprès de votre ami.",
  network: "Le serveur des parties ne répond pas. Vérifiez votre connexion.",
  link: "Impossible de joindre l'autre joueur. Réessayez.",
  version: "Vous n'avez pas la même version du jeu. Mettez-le à jour.",
  left: "L'hôte a fermé la partie.",
  map: "La carte de l’hôte est arrivée abîmée : la partie est partie sans vous.",
} as const;

/** Créer ou rejoindre une partie en ligne */
@Component({
  selector: "app-online",
  imports: [
    BackdropComponent,
    FaceComponent,
    HandicapBadgeComponent,
    IconComponent,
    KeepMapComponent,
    NgTemplateOutlet,
    PadMenuDirective,
    RouterLink,
    WishComponent,
  ],
  templateUrl: "./online.component.html",
  styleUrl: "./online.component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OnlineComponent {
  /** #/en-ligne?creer=oui : le salon s'ouvre sans rien demander */
  readonly creer = input<string>();
  /** #/en-ligne?envie=oui : un invité choisit ce qu'il propose */
  readonly envie = input<string>();

  protected readonly online = inject(OnlineService);
  protected readonly length = CODE_LENGTH;
  protected readonly name = signal(myName());
  protected readonly code = signal("");
  protected readonly trouble = computed(() => {
    const lobby = this.online.lobby();
    return lobby.step === "idle" && lobby.trouble
      ? TROUBLES[lobby.trouble]
      : null;
  });
  /** Une case par signe du code, vide tant qu'il n'est pas tapé */
  protected readonly cells = computed(() =>
    [...this.code().padEnd(CODE_LENGTH)].map((letter) => letter.trim()),
  );
  protected readonly roles = CAST;
  protected readonly featName = featName;
  /** La partie en quatre lignes ; l'hôte ouvre chacune pour la changer */
  protected readonly rows = computed(() => {
    const lobby = this.online.lobby();
    if (lobby.step !== "lobby") {
      return [];
    }
    const { map, craft, troop, rules, set } = lobby.table;
    const row = (
      step: string,
      icon: IconName,
      name: string,
      value: string,
    ) => ({
      ...{ step, icon, name, value },
    });
    return [
      craft
        ? row("carte", "rooms", `Carte de ${craft.by}`, craft.name)
        : row("carte", "map", "Carte", map ? MAPS[map].name : "Au hasard"),
      // (la horde a la sienne)
      ...(this.horde()
        ? []
        : [row("troupe", "group", "Troupe des bots", troop)]),
      row(
        ...(["mode", "sliders"] as const),
        // (sur une seule ligne, les plus longs seraient coupés sur un téléphone)
        `Mode : ${MODE_NAMES[rules.mode]}`,
        // (le nombre de chaque camp est dit au-dessus des joueurs)
        summary(rules).replace(`${sidesOf(rules)}, `, ""),
      ),
      row(
        ...(["armes", "swords", "Armes"] as const),
        isAdvisedSet(set) ? "Conseillées" : "À la carte",
      ),
    ];
  });
  /** L'image de la carte ; vide : une icône à la place */
  protected readonly view = computed(() => {
    const lobby = this.online.lobby();
    const { map = null, craft = null } =
      lobby.step === "lobby" ? lobby.table : {};
    return craft
      ? (this.online.parcel()?.photo ?? "")
      : map && `assets/menu/maps/${map}.webp`;
  });
  /** Où en est la partie qu'on attend */
  protected readonly left = computed(() => {
    const left = this.online.remaining();
    return left === null ? "" : left > 0 ? `Encore ${clock(left)}` : "Finie";
  });
  private readonly horde = computed(() => {
    const lobby = this.online.lobby();
    return lobby.step === "lobby" && lobby.table.rules.mode === "horde";
  });
  /** L'écran des envies est ouvert ; l'hôte, lui, choisit pour de bon */
  protected readonly wishing = computed(() => {
    const lobby = this.online.lobby();
    return this.envie() === "oui" && lobby.step === "lobby" && !lobby.host;
  });
  protected readonly wish = computed(() => {
    const lobby = this.online.lobby();
    return (lobby.step === "lobby" && lobby.players[lobby.me]?.wish) || null;
  });
  /** L'hôte a une envie à adopter sous la main */
  protected readonly wishes = computed(() => {
    const lobby = this.online.lobby();
    return (
      lobby.step === "lobby" &&
      lobby.players.some(({ wish, busy, playing }) => wish && !busy && !playing)
    );
  });
  /** Mon camp ; nul dans les modes sans camps */
  protected readonly camp = computed(() => {
    const lobby = this.online.lobby();
    return lobby.step === "lobby" && sided(lobby.table.rules.mode)
      ? lobby.players[lobby.me]!.camp
      : null;
  });
  protected readonly sides = computed(() => {
    const lobby = this.online.lobby();
    return lobby.step === "lobby" ? sidesOf(lobby.table.rules) : "";
  });
  protected readonly free = computed(() => {
    const lobby = this.online.lobby();
    return lobby.step === "lobby" && !this.horde()
      ? SEATS - lobby.players.length
      : 0;
  });
  protected readonly copied = signal(false);
  protected readonly count = computed(() => {
    const lobby = this.online.lobby();
    const players = lobby.step === "lobby" ? lobby.players.length : 0;
    const many = (n: number, what: string) => `${n} ${what}${n > 1 ? "s" : ""}`;
    const bots = this.horde() ? 0 : SEATS - players;
    return many(players, "joueur") + (bots > 0 ? `, ${many(bots, "bot")}` : "");
  });
  private readonly router = inject(Router);

  constructor() {
    const { online, router } = this;
    const keeper = inject(KeeperService);
    effect(() => {
      if (online.ready()) {
        void router.navigate(["/jeu"], { queryParams: { mode: "en-ligne" } });
      }
    });
    effect(() => {
      const lobby = online.lobby();
      const guest = lobby.step === "lobby" && !lobby.host;
      const parcel = guest ? online.parcel() : null;
      untracked(() => void keeper.look(parcel));
    });
    effect(() => {
      if (this.creer() === "oui") {
        // (l'adresse l'oublie aussitôt : ni un retour ni un rechargement n'en recrée un)
        void router.navigate(["/en-ligne"], { replaceUrl: true });
        untracked(() => this.open());
      }
    });
    effect((onCleanup) => {
      if (this.wishing()) {
        untracked(() => online.choose(true));
        onCleanup(() => untracked(() => online.choose(false)));
      }
    });
    // (de retour ici, l'hôte a pu retoucher sa carte)
    online.refresh();
  }

  /** Le salon qu'on tient déjà sert encore */
  private open() {
    const lobby = this.online.lobby();
    const mine = lobby.step === "lobby" && lobby.host;
    if (!mine && lobby.step !== "connecting") {
      this.create();
    }
  }

  protected rename(event: Event) {
    this.name.set((event.target as HTMLInputElement).value);
    rename(this.name());
  }

  protected type(event: Event) {
    const field = event.target as HTMLInputElement;
    field.value = cleanCode(field.value);
    this.code.set(field.value);
  }

  /** Le bouton du haut et B : quitter le salon, ou revenir au titre */
  protected back() {
    if (this.wishing()) {
      void this.router.navigate(["/en-ligne"], { replaceUrl: true });
    } else if (this.online.lobby().step === "idle") {
      void this.router.navigate(["/"]);
    } else {
      this.online.leave();
    }
  }

  protected propose(wish: Wish | null) {
    this.online.propose(wish);
    this.back();
  }

  /** Une envie en image et en deux lignes */
  protected tell({ map, mode }: Wish) {
    return {
      view: map && `assets/menu/maps/${map}.webp`,
      name: map ? MAPS[map].name : MODE_NAMES[mode!],
      more: !map ? "Carte au choix" : mode ? MODE_NAMES[mode] : "Mode au choix",
    };
  }

  protected said(wish: Wish) {
    const { name, more } = this.tell(wish);
    return `${name}, ${more}`;
  }

  protected async share(code: string) {
    const how = await share(
      `Rejoins ma partie de Chrono Chaos avec le code ${code}`,
    );
    this.copied.set(how === "copied");
  }

  protected create() {
    void goImmersive();
    void this.online.create(this.name());
  }

  protected join(event: Event) {
    event.preventDefault();
    if (this.code().length === CODE_LENGTH) {
      void goImmersive();
      void this.online.join(this.code(), this.name());
    }
  }
}
