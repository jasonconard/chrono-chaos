import { portraitOf } from "../../game/creations";
import { clock } from "../../game/hud-state";
import { lockOf } from "../../game/ligue";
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
import { myName, rename } from "../../game/my-name";
import { loadSettings, saveSettings } from "../../game/settings";
import type { Rank } from "../../game/standings";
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
  BODY,
  type Box,
  type Button,
  type Item,
  type Picture,
  type Sheet,
  type Text,
  cell,
  split,
  stepper,
} from "./sheet";

/** Ce qu'on peut ouvrir depuis les menus */
export type Launch =
  | { readonly kind: "solo" }
  | { readonly kind: "range" }
  | { readonly kind: "visit"; readonly map: MapId };

export type PageId =
  | ("home" | "solo" | "arms" | "cast" | "visits" | "comfort")
  | ("online" | "join" | "name" | "lobby" | "wish")
  | ("pause" | "over" | "loading" | "failed");

/** La partie en cours, vue des menus */
export interface Playing {
  readonly online: boolean;
  /** Peut relancer pour tout le monde */
  readonly host: boolean;
  readonly match: boolean;
  readonly ranks: readonly Rank[] | null;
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
  ...{ join: "online", name: "online", wish: "lobby" },
};

const turn = <T>(list: readonly T[], from: T, by: 1 | -1): T =>
  list[(list.indexOf(from) + by + list.length) % list.length] ?? list[0]!;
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

  constructor(private readonly desk: Desk) {}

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
    const at = (i: number) => cell(BODY, [2, 4], i);
    return {
      title: "Chrono Chaos",
      items: [
        this.button(at(0), "Jouer", () => this.go("solo"), {
          ...{ more: "Contre des bots", tone: "main" },
        }),
        this.button(at(1), "En ligne", () => this.go("online"), {
          more: "Entre amis",
        }),
        this.button(at(2), "Stand de tir", () =>
          this.desk.launch({ kind: "range" }),
        ),
        this.button(at(3), "Visiter une carte", () => this.go("visits")),
        this.button(at(4), "Personnage", () => this.go("cast"), {
          more: this.role(),
        }),
        this.button(at(5), "Armes", () => this.go("arms"), {
          more: this.kit(),
        }),
        this.button(at(6), "Confort et son", () => this.go("comfort")),
        this.button(at(7), "Quitter la VR", () => this.desk.exit(), {
          tone: "back",
        }),
      ],
    };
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
        : this.text(picture, "?", { size: 160, align: "center" }),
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
        this.button(at(2), "Armes", () => this.go("arms"), {
          more: this.kit(),
        }),
        this.button(at(3), "Personnage", () => this.go("cast"), {
          more: this.role(),
        }),
        this.leave(at(4)),
        this.button(
          ...([at(5), "C’est parti"] as const),
          () => this.desk.launch({ kind: "solo" }),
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
        this.button(
          ...([at(0), "Conseillées"] as const),
          () => save(setOf(map ?? "town")),
          { on: isAdvisedSet(set) },
        ),
        this.button(at(1), "Au hasard", () => save(drawSet(Math.random))),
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
          : this.text(picture, "?", { size: 200, align: "center" }),
        ...stepper(
          ...([at(0), made ? "Le vôtre" : "Dans la troupe"] as const),
          this.role(),
          (by) => pick(by),
        ),
        ...stepper(at(1), "Plus vite", "De dix en dix", (by) => pick(by, 10)),
        this.button(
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
          this.button(
            ...([cell(BODY, [2, 4], i), MAPS[map].name] as const),
            () => this.desk.launch({ kind: "visit", map }),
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
        this.text(
          at(0),
          busy
            ? "Connexion…"
            : trouble
              ? TROUBLES[trouble]
              : "Jusqu’à 4 joueurs, au casque ou non. Des bots prennent les autres places.",
          { size: 30, tone: trouble ? "alarm" : "soft", align: "center" },
        ),
        this.button(
          ...([at(1), "Créer une partie"] as const),
          () => void online.create(myName()),
          { tone: "main", more: "Vous recevez un code à donner", off: busy },
        ),
        this.button(at(2), "Rejoindre un ami", () => this.go("join"), {
          ...{ more: "Avec son code", off: busy },
        }),
        this.button(at(3), "Votre nom", () => this.go("name"), {
          ...{ more: myName() || "Joueur", off: busy },
        }),
        busy
          ? this.button(at(4), "Annuler", () => online.leave(), {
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
        this.text({ ...BODY, h: 90 }, line, {
          ...{ size: 64, tone: "gold", align: "center" },
        }),
        ...[...letters].map((letter, i) =>
          this.button(cell(board, [columns, rows], i, 12), letter, () =>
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
        this.button(BODY, "Effacer", () => (this.code = code.slice(0, -1))),
        this.button(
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
      this.button(BODY, "Espace", () => (this.typed = `${typed} `)),
      this.button(BODY, "Effacer", () => (this.typed = typed.slice(0, -1))),
      this.button(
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
          ...this.button(at, name, press ?? (() => undefined), { more }),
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
            ? [this.image({ ...right, h: right.h * 0.55 }, view(map))]
            : []),
          ...[where, MODE_NAMES[rules.mode], summary(rules)].map((text, i) =>
            this.text(
              { ...right, y: right.y + right.h * 0.6 + i * 52, h: 50 },
              ...([
                text,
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
        this.text({ ...left, h: 76 }, `Code : ${[...code].join(" ")}`, {
          ...{ size: 46, tone: "gold" },
        }),
        ...seats,
        ...game,
        this.leave(at(0), "Quitter"),
        this.button(
          ...([at(1), "Personnage"] as const),
          () => {
            online.choose(true);
            this.go("cast");
          },
          { more: this.role() },
        ),
        host
          ? this.button(at(2), "Lancer", () => void online.start(), {
              ...{ tone: "main", off: players.length < 2 },
              more:
                players.length < 2
                  ? "On attend un ami"
                  : plural(players.length, "joueur"),
            })
          : this.button(at(2), "Proposer", () => this.go("wish"), {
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
        ? this.text(at(0), craft ?? "Une carte au hasard", {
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
      this.button(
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
        this.button(...([at(2), "Proposer"] as const), () => send(wish), {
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
        this.button(at(0), "Reprendre", () => desk.resume(), { tone: "main" }),
        ...(playing?.match && playing.host
          ? [this.button(at(1), "Recommencer", () => desk.again())]
          : []),
        this.button(at(2), "Confort et son", () => this.go("comfort")),
        this.button(
          ...([at(3), online ? "Retour au salon" : "Menu principal"] as const),
          () => desk.quit(),
          online && playing?.host
            ? { more: "La partie s’arrête pour tous" }
            : {},
        ),
        this.button(at(4), "Quitter la VR", () => desk.exit(), {
          tone: "back",
        }),
      ],
    };
  }

  private over(): Sheet {
    const { desk } = this;
    const playing = desk.playing();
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
            this.text(name, `${i + 1}. ${rank.name}${side}`, {
              size: 34,
              tone,
            }),
            this.text(
              rest,
              `${plural(rank.kills, "victime")}, ${plural(rank.deaths, "mort")}${feat ? `, ${feat}` : ""}`,
              { size: 28, tone: rank.me ? "gold" : "soft" },
            ),
          ];
        }),
        this.button(
          ...([at(0), playing?.online ? "Salon" : "Menu principal"] as const),
          () => desk.quit(),
        ),
        playing?.online && !playing.host
          ? this.button(at(1), "L’hôte peut relancer…", () => undefined, {
              off: true,
            })
          : this.button(at(1), "Rejouer", () => desk.again(), { tone: "main" }),
      ],
    };
  }

  private say(title: string, line: string, ...last: readonly Item[]): Sheet {
    const box = { ...BODY, h: BODY.h * 0.6 };
    const text = this.text(box, line, { size: 38, align: "center" });
    return { title, items: [text, ...last] };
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
    return this.button(at, label, () => void this.back(), { tone: "back" });
  }

  private button(
    at: Box,
    label: string,
    press: () => void,
    more: Partial<Button> = {},
  ): Button {
    return { kind: "button", at, label, press, ...more };
  }

  private image(at: Box, image: string): Picture {
    return { kind: "image", at, image };
  }

  private text(at: Box, text: string, more: Partial<Text> = {}): Text {
    return { kind: "text", at, text, ...more };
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
