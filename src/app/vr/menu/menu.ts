import { portraitOf } from "../../game/creations";
import { type HudState, clock } from "../../game/hud-state";
import type { KeptScore } from "../../game/keep-score";
import { type Result, lockOf } from "../../game/ligue";
import {
  type Loadout,
  drawSet,
  fitSet,
  isAdvisedSet,
  loadLoadout,
  putWeapon,
  saveLoadout,
  setOf,
} from "../../game/loadout";
import {
  MODE_NAMES,
  type MatchRules,
  loadRules,
  saveRules,
  summary,
} from "../../game/match-rules";
import type { MapQuest } from "../../game/map-quests";
import type { SavedMap } from "../../game/map-shelf";
import type { Outcome } from "../../game/medals";
import { myName, rename } from "../../game/my-name";
import { loadSettings, saveSettings } from "../../game/settings";
import type { Rank } from "../../game/standings";
import { type Family, TRIALS, type Trial } from "../../game/trials";
import { WEAPON_NAMES } from "../../game/weapon-names";
import { MODES, type Wish, adopted } from "../../game/wish";
import { CODE_LENGTH, LETTERS } from "../../net/code";
import type { OnlineService } from "../../net/online.service";
import { TROUBLES } from "../../net/troubles";
import { WEAPONS } from "../../sim/armory";
import { CAST, CASTS, type CastId } from "../../sim/cast";
import type { Level } from "../../sim/level";
import {
  MAPS,
  MAP_IDS,
  type MapId,
  mostBots,
  packedBots,
} from "../../sim/maps";
import { sided } from "../../sim/quests";
import type { VrPrefs } from "../prefs";
import {
  type DarePages,
  familiesSheet,
  resultSheet,
  trialSheet,
  trialsSheet,
} from "./dares";
import {
  type MapPages,
  PER_PAGE,
  mapSheet,
  mapsSheet,
  questSheet,
} from "./own-maps";
import { button, picture, text, turn } from "./parts";
import {
  BODY,
  type Box,
  type Button,
  type Item,
  type Sheet,
  cell,
  split,
  stepper,
} from "./sheet";

/** Ce qu'on peut ouvrir depuis les menus */
export type Launch =
  | { readonly kind: "solo" }
  | { readonly kind: "range" }
  | { readonly kind: "visit"; readonly map: MapId }
  | { readonly kind: "trial"; readonly trial: Trial }
  /** Une de ses cartes, contre des bots ; ou son défi */
  | { readonly kind: "own"; readonly id: string; readonly quest: boolean };

export type PageId =
  | ("home" | "solo" | "arms" | "cast" | "visits" | "comfort")
  | ("league" | "family" | "trial" | "maps" | "map")
  | ("online" | "join" | "name" | "lobby" | "wish")
  | ("pause" | "over" | "loading" | "failed");

/** La partie en cours, vue des menus */
export interface Playing {
  readonly online: boolean;
  /** Peut relancer pour tout le monde */
  readonly host: boolean;
  readonly match: boolean;
  readonly ranks: readonly Rank[] | null;
  /** Une épreuve de la ligue, et ce qu'elle a donné */
  readonly trial?: Trial | null;
  readonly result?: Result | null;
  readonly tale?: HudState["tale"];
  /** Le défi d'une carte à soi, et son score */
  readonly quest?: { readonly name: string; readonly goals: MapQuest } | null;
  readonly tried?: Outcome | null;
  readonly score?: KeptScore | null;
}

/** Ce que les menus demandent au casque */
export interface Desk {
  readonly online: Pick<
    OnlineService,
    | ("lobby" | "remaining" | "create" | "join" | "start" | "leave")
    | ("side" | "adopt" | "propose" | "choose" | "refresh")
  >;
  /** Nulle : on n'est pas en partie */
  playing(): Playing | null;
  prefs(): VrPrefs;
  /** Ses cartes ; nulles : on les lit encore */
  maps(): readonly SavedMap[] | null;
  /** Confort ou volumes changés : tout de suite */
  tune(prefs: VrPrefs): void;
  launch(what: Launch): void;
  resume(): void;
  again(): void;
  /** Quitte la partie : aux menus, ou au salon */
  quit(): void;
  /** Quitte le casque */
  exit(): void;
}

const LEVELS: readonly (readonly [Level, string])[] = [
  ["easy", "Facile"],
  ["normal", "Normal"],
  ["hard", "Difficile"],
];
/** Au classement, les premiers ; soi en plus, si l'on est plus loin */
const TOP = 6;
/** Les lettres d'un nom : celles du code, et celles qu'il évite */
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const NAME_LENGTH = 14;
/** Où ramène « Retour » */
const UP: Partial<Record<PageId, PageId>> = {
  ...{ solo: "home", visits: "home", online: "home", failed: "home" },
  ...{ league: "home", family: "league", trial: "family" },
  ...{ maps: "home", map: "maps" },
  ...{ join: "online", name: "online", wish: "lobby" },
};

const plural = (count: number, word: string) =>
  `${count} ${word}${count > 1 ? "s" : ""}`;
const view = (map: MapId) => `assets/menu/maps/${map}.webp`;

/** Les menus du casque : quelle page, et ce que font ses boutons. Rien n'est dessiné ici. */
export class Menu {
  page: PageId = "home";
  /** Les pages communes reviennent d'où l'on vient */
  private from: PageId = "home";
  private code = "";
  private typed = "";
  private wish: Wish = { map: null, mode: null };
  private family: Family = "amateur";
  private trial: Trial = TRIALS[0]!;
  private map: SavedMap | null = null;
  private leaf = 0;
  /** La partie finie, on revient là d'où on l'a lancée */
  private start: PageId = "home";
  private readonly dares: DarePages = {
    pick: (family) => {
      this.family = family;
      this.page = "family";
    },
    show: (trial) => this.show(trial),
    play: (trial) => this.launch({ kind: "trial", trial }, "trial"),
    cast: () => this.go("cast"),
    leave: (at) => this.leave(at),
  };
  private readonly own: MapPages = {
    show: (map) => {
      this.map = map;
      this.page = "map";
    },
    leaf: (by) => {
      const { length } = this.desk.maps() ?? [];
      const last = Math.max(0, Math.ceil(length / PER_PAGE) - 1);
      this.leaf = Math.min(last, Math.max(0, this.leaf + by));
    },
    play: ({ id }, quest) => this.launch({ kind: "own", id, quest }, "map"),
    arms: () => this.go("arms"),
    cast: () => this.go("cast"),
    leave: (at) => this.leave(at),
  };

  constructor(private readonly desk: Desk) {}

  /** De retour dans l'antichambre */
  land(): void {
    this.page = this.start;
  }

  /** Une nouvelle visite du casque commence à l'accueil */
  reset(): void {
    this.start = "home";
    this.leaf = 0;
  }

  private launch(what: Launch, from: PageId = "home"): void {
    this.start = from;
    this.desk.launch(what);
  }

  private show(trial: Trial): void {
    this.trial = trial;
    this.family = trial.family;
    this.page = "trial";
  }

  go(page: PageId): void {
    if (page === "arms" || page === "cast" || page === "comfort") {
      this.from = this.page;
    }
    if (page === "join") {
      this.code = "";
    } else if (page === "name") {
      this.typed = myName();
    } else if (page === "wish") {
      this.wish = { map: null, mode: null };
    }
    this.page = page;
  }

  /** B, Y, ou le bouton « Retour » ; faux : il n'y a rien derrière */
  back(): boolean {
    const { page, desk } = this;
    if (page === "arms" || page === "cast" || page === "comfort") {
      this.page = this.from;
      this.settle();
    } else if (page === "pause") {
      desk.resume();
    } else if (page === "lobby") {
      desk.online.leave();
      this.page = "online";
    } else if (UP[page]) {
      this.page = UP[page];
    } else {
      return false;
    }
    return true;
  }

  /** La page telle qu'elle est maintenant */
  sheet(): Sheet {
    this.follow();
    switch (this.page) {
      case "home":
        return this.home();
      case "solo":
        return this.solo();
      case "arms":
        return this.arms();
      case "cast":
        return this.cast();
      case "visits":
        return this.visits();
      case "comfort":
        return this.comfort();
      case "league":
        return familiesSheet(this.dares);
      case "family":
        return trialsSheet(this.family, this.dares);
      case "trial":
        return trialSheet(this.trial, this.role(), this.dares);
      case "maps":
        return mapsSheet(this.desk.maps(), this.leaf, this.own);
      case "map":
        return this.mine();
      case "online":
        return this.online();
      case "join":
        return this.join();
      case "name":
        return this.naming();
      case "lobby":
        return this.lobby();
      case "wish":
        return this.wishing();
      case "pause":
        return this.pause();
      case "over":
        return this.over();
      case "loading":
        return this.say("Chargement…", "La carte se prépare. Un instant.");
      case "failed":
        return this.say(
          ...([
            "Raté",
            "La carte s’est arrêtée. Réessayez, ou prenez-en une autre.",
          ] as const),
          this.out(),
        );
    }
  }

  /** Le salon s'ouvre, ou se ferme, sans qu'on appuie */
  private follow(): void {
    const { step } = this.desk.online.lobby();
    const waits = this.page === "online" || this.page === "join";
    const inside = this.page === "lobby" || this.page === "wish";
    if (step === "lobby" && waits) {
      this.page = "lobby";
    } else if (step === "idle" && inside) {
      this.page = "online";
    }
  }

  /** En ligne, l'hôte montre à tous ce qu'il vient de choisir */
  private settle(): void {
    const { online } = this.desk;
    const lobby = online.lobby();
    if (lobby.step !== "lobby") {
      return;
    }
    if (lobby.host) {
      online.refresh();
    }
    online.choose(false);
  }

  private home(): Sheet {
    const at = (i: number) => cell(BODY, [2, 5], i);
    return {
      title: "Chrono Chaos",
      items: [
        button(at(0), "Jouer", () => this.go("solo"), {
          ...{ more: "Contre des bots", tone: "main" },
        }),
        button(at(1), "En ligne", () => this.go("online"), {
          more: "Entre amis",
        }),
        button(at(2), "Ligue et défis", () => this.go("league"), {
          more: "Des médailles et des personnages",
        }),
        button(at(3), "Vos cartes", () => this.go("maps"), {
          more: "Celles de l’éditeur",
        }),
        button(at(4), "Stand de tir", () => this.launch({ kind: "range" })),
        button(at(5), "Visiter une carte", () => this.go("visits")),
        button(at(6), "Personnage", () => this.go("cast"), {
          more: this.role(),
        }),
        button(at(7), "Armes", () => this.go("arms"), {
          more: this.kit(),
        }),
        button(at(8), "Confort et son", () => this.go("comfort")),
        button(at(9), "Quitter la VR", () => this.desk.exit(), {
          tone: "back",
        }),
      ],
    };
  }

  private mine(): Sheet {
    const { desk, own } = this;
    // (relue : son score a pu changer)
    const map = desk.maps()?.find(({ id }) => id === this.map!.id) ?? this.map!;
    return mapSheet(
      ...([map, desk.prefs(), (prefs: VrPrefs) => desk.tune(prefs)] as const),
      ...([[this.kit(), this.role()], own] as const),
    );
  }

  /** Carte et mode, à gauche l'image ; en solo comme pour l'hôte */
  private choices(box: Box): readonly Item[] {
    const { map } = loadLoadout();
    const rules = loadRules();
    const [picture, rest] = split(box, 0.42);
    const row = (i: number) => cell(rest, [1, 2], i);
    return [
      map
        ? { kind: "image", at: picture, image: view(map) }
        : text(picture, "?", { size: 160, align: "center" }),
      ...stepper(row(0), "Carte", map ? MAPS[map].name : "Au hasard", (by) =>
        this.choose({ map: turn([null, ...MAP_IDS], map, by) }),
      ),
      ...stepper(row(1), "Mode", MODE_NAMES[rules.mode], (by) =>
        this.choose({ mode: turn(MODES, rules.mode, by) }),
      ),
    ];
  }

  /** Une autre carte ou un autre mode : ils s'accordent, et les armes suivent */
  private choose({ map, mode }: Partial<Wish>): void {
    const [old, rules] = [loadLoadout(), loadRules()];
    if (map === null) {
      // (au hasard : la horde, elle, n'est pas partout)
      const calm = rules.mode === "horde";
      const next = { ...old, map, mine: null, invented: false };
      saveLoadout({ ...next, set: fitSet(old.set, null) });
      if (calm) {
        saveRules(adopted({ map: null, mode: "solo" }, next, rules).rules);
      }
    } else {
      const wish = { map: map ?? null, mode: mode ?? null };
      const next = adopted(wish, old, rules);
      saveLoadout({ ...next.loadout, mine: null, invented: false });
      saveRules(next.rules);
    }
    this.settle();
  }

  private solo(): Sheet {
    const prefs = this.desk.prefs();
    const { map } = loadLoadout();
    const { level } = loadSettings();
    const rules = loadRules();
    const most = crowdIn(rules, map);
    const { bots } = soloRules(rules, map, prefs);
    const [top, low] = [
      { ...BODY, h: 250 },
      { ...BODY, y: BODY.y + 270, h: BODY.h - 270 },
    ];
    const at = (i: number) => cell(low, [2, 3], i);
    return {
      title: "Jouer contre des bots",
      items: [
        ...this.choices(top),
        ...stepper(at(0), "Adversaires", `${bots}`, (by) =>
          this.desk.tune({
            ...prefs,
            bots: Math.min(most, Math.max(1, bots + by)),
          }),
        ),
        ...stepper(
          ...([at(1), "Difficulté"] as const),
          LEVELS.find(([id]) => id === level)![1],
          (by) => {
            const ids = LEVELS.map(([id]) => id);
            saveSettings({ ...loadSettings(), level: turn(ids, level, by) });
          },
        ),
        button(at(2), "Armes", () => this.go("arms"), {
          more: this.kit(),
        }),
        button(at(3), "Personnage", () => this.go("cast"), {
          more: this.role(),
        }),
        this.leave(at(4)),
        button(
          ...([at(5), "C’est parti"] as const),
          () => this.launch({ kind: "solo" }),
          { tone: "main", more: summary(soloRules(rules, map, prefs)) },
        ),
      ],
    };
  }

  private arms(): Sheet {
    const loadout = loadLoadout();
    const { set, map } = loadout;
    const save = (next: Loadout["set"]) =>
      saveLoadout({ ...loadout, set: next });
    const ids = WEAPONS.map(({ id }) => id);
    const [list, side] = split(BODY, 0.66);
    const at = (i: number) => cell(side, [1, 4], i);
    return {
      title: "Les armes de la partie",
      items: [
        ...set.flatMap((id, i) => {
          const [picture, rest] = split(cell(list, [1, 5], i, 14), 0.24);
          return [
            {
              kind: "image",
              at: picture,
              image: `assets/menu/arms/${id}.webp`,
            },
            ...stepper(
              ...([
                rest,
                i === 0 ? "Au départ, pour tous" : "À trouver",
              ] as const),
              WEAPON_NAMES[id],
              (by) => save(putWeapon(set, i, turn(ids, id, by))),
            ),
          ] as readonly Item[];
        }),
        button(
          ...([at(0), "Conseillées"] as const),
          () => save(setOf(map ?? "town")),
          { on: isAdvisedSet(set) },
        ),
        button(at(1), "Au hasard", () => save(drawSet(Math.random))),
        this.leave(at(3), "Valider"),
      ],
    };
  }

  private cast(): Sheet {
    const loadout = loadLoadout();
    const { cast, made } = loadout;
    // (ceux qu'on n'a pas encore gagnés ne se choisissent pas)
    const open = CASTS.filter((id) => !lockOf(id));
    const list: readonly (CastId | null)[] = [null, ...open];
    const pick = (by: 1 | -1, times = 1) => {
      let next = cast;
      for (let i = 0; i < times; i++) {
        next = turn(list, next, by);
      }
      saveLoadout({ ...loadout, cast: next, made: null });
    };
    const [picture, rest] = split(BODY, 0.36);
    const at = (i: number) => cell(rest, [1, 4], i);
    return {
      title: "Votre personnage",
      items: [
        cast || made
          ? {
              kind: "image",
              at: picture,
              image: portraitOf(cast ?? "cowboy", made),
              face: true,
            }
          : text(picture, "?", { size: 200, align: "center" }),
        ...stepper(
          ...([at(0), made ? "Le vôtre" : "Dans la troupe"] as const),
          this.role(),
          (by) => pick(by),
        ),
        ...stepper(at(1), "Plus vite", "De dix en dix", (by) => pick(by, 10)),
        button(
          ...([at(2), "Au hasard"] as const),
          () => saveLoadout({ ...loadout, cast: null, made: null }),
          { on: !cast && !made },
        ),
        this.leave(at(3), "Valider"),
      ],
    };
  }

  private visits(): Sheet {
    return {
      title: "Visiter une carte",
      items: [
        ...MAP_IDS.map((map, i) =>
          button(
            ...([cell(BODY, [2, 4], i), MAPS[map].name] as const),
            () => this.launch({ kind: "visit", map }),
            { more: MAPS[map].era, image: view(map) },
          ),
        ),
        this.leave(cell(BODY, [2, 4], 7)),
      ],
    };
  }

  private comfort(): Sheet {
    const prefs = this.desk.prefs();
    const settings = loadSettings();
    const at = (i: number) => cell(BODY, [2, 4], i);
    const flag = (
      i: number,
      key: "seated" | "smooth" | "vignette",
      name: string,
      [off, on]: readonly [string, string],
    ) =>
      stepper(at(i), name, prefs[key] ? on : off, () =>
        this.desk.tune({ ...prefs, [key]: !prefs[key] }),
      );
    const level = (
      i: number,
      key: "volume" | "music" | "effects",
      name: string,
    ) =>
      stepper(at(i), name, `${settings[key]} %`, (by) => {
        const value = Math.min(100, Math.max(0, settings[key] + by * 10));
        saveSettings({ ...settings, [key]: value });
        this.desk.tune(prefs);
      });
    return {
      title: "Confort et son",
      items: [
        ...flag(0, "seated", "Position", ["Debout", "Assis"]),
        ...level(1, "volume", "Volume"),
        ...flag(2, "smooth", "Tourner", ["Par crans", "D’un trait"]),
        ...level(3, "music", "Musique"),
        ...flag(4, "vignette", "Bords sombres en marchant", ["Non", "Oui"]),
        ...level(5, "effects", "Bruitages"),
        this.leave(at(6)),
      ],
    };
  }

  private online(): Sheet {
    const { online } = this.desk;
    const lobby = online.lobby();
    const busy = lobby.step === "connecting";
    const trouble = lobby.step === "idle" && lobby.trouble;
    const at = (i: number) => cell(BODY, [1, 5], i);
    return {
      title: "En ligne",
      items: [
        text(
          at(0),
          busy
            ? "Connexion…"
            : trouble
              ? TROUBLES[trouble]
              : "Jusqu’à 4 joueurs, au casque ou non. Des bots prennent les autres places.",
          { size: 30, tone: trouble ? "alarm" : "soft", align: "center" },
        ),
        button(
          ...([at(1), "Créer une partie"] as const),
          () => void online.create(myName()),
          { tone: "main", more: "Vous recevez un code à donner", off: busy },
        ),
        button(at(2), "Rejoindre un ami", () => this.go("join"), {
          ...{ more: "Avec son code", off: busy },
        }),
        button(at(3), "Votre nom", () => this.go("name"), {
          ...{ more: myName() || "Joueur", off: busy },
        }),
        busy
          ? button(at(4), "Annuler", () => online.leave(), {
              tone: "back",
            })
          : this.leave(at(4)),
      ],
    };
  }

  /** Des touches à viser ; `line` : ce qui est déjà tapé */
  private keys(
    title: string,
    line: string,
    letters: string,
    type: (letter: string) => void,
    last: readonly Button[],
  ): Sheet {
    const board = { ...BODY, y: BODY.y + 110, h: BODY.h - 230 };
    const foot = { ...BODY, y: BODY.y + BODY.h - 100, h: 100 };
    const columns = 9;
    const rows = Math.ceil(letters.length / columns);
    return {
      title,
      items: [
        text({ ...BODY, h: 90 }, line, {
          ...{ size: 64, tone: "gold", align: "center" },
        }),
        ...[...letters].map((letter, i) =>
          button(cell(board, [columns, rows], i, 12), letter, () =>
            type(letter),
          ),
        ),
        ...last.map((button, i) => ({
          ...button,
          at: cell(foot, [last.length, 1], i),
        })),
      ],
    };
  }

  private join(): Sheet {
    const { code } = this;
    const { online } = this.desk;
    const busy = online.lobby().step === "connecting";
    const lobby = online.lobby();
    const trouble = lobby.step === "idle" && lobby.trouble;
    const line = [...code.padEnd(CODE_LENGTH, "·")].join(" ");
    return this.keys(
      busy
        ? "Connexion…"
        : trouble
          ? TROUBLES[trouble]
          : "Le code de votre ami",
      ...([line, LETTERS] as const),
      (letter) => (this.code = (code + letter).slice(0, CODE_LENGTH)),
      [
        this.leave(BODY),
        button(BODY, "Effacer", () => (this.code = code.slice(0, -1))),
        button(
          ...([BODY, "Rejoindre"] as const),
          () => void online.join(code, myName()),
          { tone: "main", off: busy || code.length < CODE_LENGTH },
        ),
      ],
    );
  }

  private naming(): Sheet {
    const { typed } = this;
    // (une majuscule, puis des minuscules : plus doux au-dessus d'une tête)
    const add = (letter: string) => {
      const next = /^$| $/.test(typed) ? letter : letter.toLowerCase();
      this.typed = (typed + next).slice(0, NAME_LENGTH);
    };
    return this.keys("Votre nom", `${typed}_`, ALPHABET, add, [
      this.leave(BODY),
      button(BODY, "Espace", () => (this.typed = `${typed} `)),
      button(BODY, "Effacer", () => (this.typed = typed.slice(0, -1))),
      button(
        ...([BODY, "Valider"] as const),
        () => {
          rename(typed.trim());
          this.back();
        },
        { tone: "main" },
      ),
    ]);
  }

  private lobby(): Sheet {
    const { online } = this.desk;
    const lobby = online.lobby();
    if (lobby.step !== "lobby") {
      return this.say("Salon", "Connexion…");
    }
    const { players, me, host, code, table } = lobby;
    const { rules, map, craft } = table;
    const sides = sided(rules.mode);
    const [left, right] = split({ ...BODY, h: BODY.h - 120 }, 0.5);
    const foot = { ...BODY, y: BODY.y + BODY.h - 100, h: 100 };
    const seats = players.flatMap((player, i): readonly Item[] => {
      const at = cell(
        { ...left, y: left.y + 90, h: left.h - 90 },
        [1, 4],
        i,
        12,
      );
      const { wish } = player;
      const doing = player.playing
        ? "En partie"
        : player.busy
          ? "Choisit…"
          : wish
            ? `Aimerait : ${wishText(wish)}`
            : sides
              ? `Camp ${player.camp + 1}`
              : i === 0
                ? "L’hôte"
                : "Prêt";
      const name = `${player.name}${i === me ? " (vous)" : ""}`;
      // (chacun change son camp ; l'hôte adopte une envie)
      const press =
        host && wish
          ? () => online.adopt(i)
          : sides && i === me
            ? () => online.side(player.camp === 0 ? 1 : 0)
            : null;
      const more = press
        ? `${doing} (${host && wish ? "l’adopter" : "en changer"})`
        : doing;
      const image =
        player.cast && portraitOf(player.cast, player.made?.id ?? null);
      return [
        {
          ...button(at, name, press ?? (() => undefined), { more }),
          ...(image ? { image, face: true } : {}),
        },
      ];
    });
    const where = craft ? craft.name : map ? MAPS[map].name : "Au hasard";
    const remaining = online.remaining();
    const game: readonly Item[] = host
      ? [...this.hosting({ ...right, h: right.h }, craft?.name ?? null)]
      : [
          ...(map && !craft
            ? [picture({ ...right, h: right.h * 0.55 }, view(map))]
            : []),
          ...[where, MODE_NAMES[rules.mode], summary(rules)].map((line, i) =>
            text(
              { ...right, y: right.y + right.h * 0.6 + i * 52, h: 50 },
              ...([
                line,
                { size: i === 0 ? 40 : 30, tone: i === 2 ? "soft" : "plain" },
              ] as const),
            ),
          ),
        ];
    const wait = players[0]?.playing
      ? remaining
        ? `Encore ${clock(remaining)}`
        : "Vous jouez la suivante"
      : "L’hôte va lancer…";
    const at = (i: number) => cell(foot, [3, 1], i);
    return {
      title: "Salon",
      items: [
        text({ ...left, h: 76 }, `Code : ${[...code].join(" ")}`, {
          ...{ size: 46, tone: "gold" },
        }),
        ...seats,
        ...game,
        this.leave(at(0), "Quitter"),
        button(
          ...([at(1), "Personnage"] as const),
          () => {
            online.choose(true);
            this.go("cast");
          },
          { more: this.role() },
        ),
        host
          ? button(at(2), "Lancer", () => void online.start(), {
              ...{ tone: "main", off: players.length < 2 },
              more:
                players.length < 2
                  ? "On attend un ami"
                  : plural(players.length, "joueur"),
            })
          : button(at(2), "Proposer", () => this.go("wish"), {
              more: wait,
            }),
      ],
    };
  }

  /** La partie que l'hôte prépare */
  private hosting(box: Box, craft: string | null): readonly Item[] {
    const rules = loadRules();
    const { map } = loadLoadout();
    const at = (i: number) => cell(box, [1, 4], i, 14);
    return [
      craft || !map
        ? text(at(0), craft ?? "Une carte au hasard", {
            ...{ size: 34, align: "center" },
          })
        : { kind: "image", at: at(0), image: view(map) },
      ...stepper(
        ...([
          at(1),
          "Carte",
          craft ?? (map ? MAPS[map].name : "Au hasard"),
        ] as const),
        (by) => this.choose({ map: turn([null, ...MAP_IDS], map, by) }),
      ),
      ...stepper(at(2), "Mode", MODE_NAMES[rules.mode], (by) =>
        this.choose({ mode: turn(MODES, rules.mode, by) }),
      ),
      button(
        ...([at(3), "Armes"] as const),
        () => {
          this.desk.online.choose(true);
          this.go("arms");
        },
        { more: this.kit() },
      ),
    ];
  }

  /** Un invité dit ce qu'il aimerait jouer ensuite */
  private wishing(): Sheet {
    const { wish } = this;
    const { online } = this.desk;
    const at = (i: number) => cell(BODY, [1, 4], i);
    const send = (next: Wish | null) => {
      online.propose(next);
      this.back();
    };
    return {
      title: "Ce que vous aimeriez jouer",
      items: [
        ...stepper(
          ...([at(0), "Carte"] as const),
          wish.map ? MAPS[wish.map].name : "Peu importe",
          (by) =>
            (this.wish = {
              ...wish,
              map: turn([null, ...MAP_IDS], wish.map, by),
            }),
        ),
        ...stepper(
          ...([at(1), "Mode"] as const),
          wish.mode ? MODE_NAMES[wish.mode] : "Peu importe",
          (by) =>
            (this.wish = {
              ...wish,
              mode: turn([null, ...MODES], wish.mode, by),
            }),
        ),
        button(...([at(2), "Proposer"] as const), () => send(wish), {
          tone: "main",
          off: !wish.map && !wish.mode,
        }),
        this.leave(at(3)),
      ],
    };
  }

  private pause(): Sheet {
    const { desk } = this;
    const playing = desk.playing();
    const online = playing?.online ?? false;
    const at = (i: number) => cell(BODY, [1, 5], i);
    return {
      title: online ? "La partie continue" : "Pause",
      items: [
        button(at(0), "Reprendre", () => desk.resume(), { tone: "main" }),
        ...(playing?.match && playing.host
          ? [button(at(1), "Recommencer", () => desk.again())]
          : []),
        button(at(2), "Confort et son", () => this.go("comfort")),
        button(
          ...([at(3), online ? "Retour au salon" : "Menu principal"] as const),
          () => desk.quit(),
          online && playing?.host
            ? { more: "La partie s’arrête pour tous" }
            : {},
        ),
        button(at(4), "Quitter la VR", () => desk.exit(), {
          tone: "back",
        }),
      ],
    };
  }

  private over(): Sheet {
    const { desk } = this;
    const playing = desk.playing();
    const { trial, result, tale, quest, tried, score } = playing ?? {};
    const acts = { again: () => desk.again(), quit: () => desk.quit() };
    if (trial && result) {
      const onward = (next: Trial) => {
        desk.quit();
        this.show(next);
      };
      return resultSheet(trial, result, tale, { ...acts, onward });
    }
    if (quest && tried) {
      const { name, goals } = quest;
      return questSheet(name, goals, tried, score ?? null, acts);
    }
    const ranks = playing?.ranks ?? [];
    const mine = ranks.findIndex(({ me }) => me);
    const team = ranks[mine]?.mine != null;
    const won = team || ranks[mine]?.wave ? ranks[mine]?.won : mine === 0;
    const rows = ranks
      .map((rank, i) => ({ rank, i }))
      .filter(({ i }) => i < TOP || i === mine);
    const list = { ...BODY, h: BODY.h - 130 };
    const foot = { ...BODY, y: BODY.y + BODY.h - 100, h: 100 };
    const at = (i: number) => cell(foot, [2, 1], i);
    const wave = ranks[mine]?.wave;
    return {
      title: wave
        ? `Vague ${wave}`
        : won
          ? "Victoire !"
          : team
            ? "Défaite"
            : `Partie finie : ${mine + 1}e`,
      items: [
        ...rows.flatMap(({ rank, i }, row) => {
          const box = cell(list, [1, TOP + 1], row, 8);
          const [name, rest] = split(box, 0.5);
          const tone = rank.me ? "gold" : "plain";
          const side =
            rank.mine === null ? "" : rank.mine ? " (nous)" : " (eux)";
          // (« Figurant » : justement, on n'a rien eu)
          const feat = rank.feats.find(({ name }) => name !== "Figurant")?.name;
          return [
            text(name, `${i + 1}. ${rank.name}${side}`, {
              size: 34,
              tone,
            }),
            text(
              rest,
              `${plural(rank.kills, "victime")}, ${plural(rank.deaths, "mort")}${feat ? `, ${feat}` : ""}`,
              { size: 28, tone: rank.me ? "gold" : "soft" },
            ),
          ];
        }),
        button(
          ...([at(0), playing?.online ? "Salon" : "Menu principal"] as const),
          () => desk.quit(),
        ),
        playing?.online && !playing.host
          ? button(at(1), "L’hôte peut relancer…", () => undefined, {
              off: true,
            })
          : button(at(1), "Rejouer", () => desk.again(), { tone: "main" }),
      ],
    };
  }

  private say(title: string, line: string, ...last: readonly Item[]): Sheet {
    const box = { ...BODY, h: BODY.h * 0.6 };
    const words = text(box, line, { size: 38, align: "center" });
    return { title, items: [words, ...last] };
  }

  private out(): Button {
    return this.leave(cell(BODY, [1, 5], 4));
  }

  private role(): string {
    const { cast, made } = loadLoadout();
    return made ? "Créé par vous" : cast ? CAST[cast].name : "Au hasard";
  }

  private kit(): string {
    return isAdvisedSet(loadLoadout().set) ? "Conseillées" : "À la carte";
  }

  private leave(at: Box, label = "Retour"): Button {
    return button(at, label, () => void this.back(), { tone: "back" });
  }
}

const wishText = ({ map, mode }: Wish): string =>
  [map && MAPS[map].name, mode && MODE_NAMES[mode]].filter(Boolean).join(", ");

/** La horde garde son compte : au-delà, ses corps rares prennent la place de la foule */
const crowdIn = ({ mode }: MatchRules, map: MapId | null): number =>
  mode === "horde" ? mostBots(map) : packedBots(map);

/** Les règles d'une partie en solo au casque : le mode choisi, avec son nombre à soi */
export const soloRules = (
  rules: MatchRules,
  map: MapId | null,
  { bots }: VrPrefs,
): MatchRules => ({ ...rules, bots: Math.min(bots, crowdIn(rules, map)) });
