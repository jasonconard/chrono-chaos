import {
  type Creation,
  LONGEST_NAME,
  MOST_CREATIONS,
  dropCreation,
  loadCreations,
  newCreationId,
  putCreation,
} from "../../game/creations";
import { locks } from "../../game/ligue";
import { loadLoadout, saveLoadout } from "../../game/loadout";
import {
  type Notches,
  hexOf,
  notchesOf,
  paletteOf,
} from "../../game/look-colors";
import {
  type Draft,
  type Dyed,
  channelsOf,
  cheer,
  colorOf,
  defaultVoice,
  figure,
  fitLook,
  gauge,
  isUsable,
  paint,
  sameDraft,
  strike,
  trot,
  wear,
} from "../../game/look-draft";
import { FIGURES, figureLike } from "../../game/look-figures";
import {
  GAIT_NAMES,
  MEASURE_NAMES,
  MOOD_NAMES,
  POSE_NAMES,
  SLOT_HINTS,
  colorNames,
} from "../../game/look-names";
import { randomFace, randomLook, randomName } from "../../game/look-random";
import {
  type Step,
  isFace,
  isHead,
  isIn,
  slotOf,
  stepsOf,
  tabsOf,
} from "../../game/look-sections";
import { voiceOf } from "../../audio/voices";
import { cleanName } from "../../net/code";
import {
  type Catalog,
  isHidden,
  partsOf,
  piecesFor,
} from "../../render/look/catalog";
import {
  type History,
  NOTHING,
  record,
  redo,
  undo,
} from "../../shared/history";
import { CAST, CASTS, type CastId } from "../../sim/cast";
import { GAITS, type GaitId, usualGait } from "../../sim/gait";
import {
  BODIES,
  BODY_IDS,
  type BodyId,
  type Look,
  MEASURES,
  MOODS,
  type Mood,
  NOTCH,
  POSES,
  type Pose,
  type Slot,
  isOptional,
} from "../../sim/look";
import { nameSheet } from "./keys";
import { button, text, turn } from "./parts";
import {
  BODY,
  type Box,
  type Item,
  type Sheet,
  cell,
  split,
  stepper,
} from "./sheet";

/** Ce qui vient de Three.js et du son : le personnage debout à côté du panneau */
export interface Mirror {
  /** Échoue si ce corps n'a pas de pièces */
  catalog(body: BodyId): Promise<Catalog>;
  /** Faux : une autre demande l'a remplacé */
  wear(look: Look): Promise<boolean>;
  live(pose: Pose, mood: Mood): void;
  run(gait: GaitId | null): void;
  /** De près, pour le visage */
  frame(close: boolean): void;
  portrait(look: Look): Promise<string>;
  say(voice: CastId): void;
  close(): void;
}

interface Question {
  readonly title: string;
  readonly line: string;
  readonly yes: string;
  readonly no?: string;
  done?(): void;
}

const FULL: Question = {
  title: "Liste pleine",
  line: `Vous avez déjà ${MOST_CREATIONS} personnages. Supprimez-en un d’abord.`,
  yes: "Compris",
};
const REFUSED: Question = {
  title: "Pas enregistré",
  line: "Cet appareil a refusé : son stockage est plein ou bloqué.",
  yes: "Compris",
};

/** De haut en bas : les onglets, leurs parties, les choix, et ce qu'on en fait */
const ROWS = {
  ...{ tabs: { ...BODY, h: 70 }, parts: { ...BODY, y: 212, h: 58 } },
  ...{ body: { ...BODY, y: 284, h: 356 }, foot: { ...BODY, y: 660, h: 90 } },
} as const;
/** Pièces par page, deux rangées */
const COLUMNS = 4;
const PER_PAGE = 2 * COLUMNS;
/** Les crans des trois jauges d'une couleur libre */
const run = (from: number, to: number, by: number) =>
  Array.from({ length: (to - from) / by + 1 }, (_, i) => from + i * by);
const STRIPS = [
  { key: "hue", stops: run(0, 330, 30) },
  { key: "vivid", stops: run(0, 100, 10) },
  { key: "light", stops: run(10, 90, 10) },
] as const;

const near = (stops: readonly number[], value: number): number =>
  stops.reduce((a, b) => (Math.abs(b - value) < Math.abs(a - value) ? b : a));
const signed = (notch: number): string =>
  notch > 0 ? `+${notch}` : `${notch}`.replace("-", "−");

/** Le créateur de personnage au casque : les mêmes choix que sur les autres écrans */
export class Maker {
  private made: Creation | null = null;
  private first: Draft | null = null;
  private draft: Draft | null = null;
  private history: History<Draft> = NOTHING;
  private catalogs: Partial<Record<BodyId, Catalog>> = {};
  private step: Step = "identite";
  private leaf = 0;
  private dyed: Dyed | null = null;
  /** Une couleur libre, et ses crans : un gris n'a plus de teinte, on garde la sienne */
  private free = false;
  private notches: Notches | null = null;
  private typed: string | null = null;
  private question: Question | null = null;
  private state: "loading" | "ready" | "failed" = "loading";
  private saving = false;
  /** Change à chaque ouverture : ce qui arrive trop tard ne compte plus */
  private visit = 0;

  constructor(
    private readonly mirror: Mirror,
    /** Fini : enregistré, supprimé ou abandonné */
    private readonly leave: () => void,
  ) {}

  /** `made` : celui qu'on modifie ; nul : un nouveau */
  open(made: Creation | null): void {
    this.made = made;
    this.first = this.draft = this.typed = null;
    this.question = !made && this.full() ? FULL : null;
    Object.assign(this, { history: NOTHING, step: "identite", leaf: 0 });
    this.free = this.saving = false;
    void this.load();
  }

  /** La page s'en va, sans rien enregistrer */
  close(): void {
    this.visit++;
    this.mirror.close();
  }

  back(): void {
    if (this.question) {
      this.question = null;
    } else if (this.typed !== null) {
      this.typed = null;
    } else if (
      this.draft &&
      this.first &&
      !this.saving &&
      !sameDraft(this.draft, this.first)
    ) {
      this.question = {
        title: "Quitter sans enregistrer ?",
        line: "Vos changements seront perdus.",
        ...{ yes: "Quitter", no: "Rester" },
        done: () => this.exit(),
      };
    } else {
      this.exit();
    }
  }

  sheet(): Sheet {
    const { question, typed, draft, state } = this;
    if (question) {
      return this.asked(question);
    }
    if (typed !== null) {
      return nameSheet("Son nom", typed, LONGEST_NAME, {
        type: (name) => (this.typed = name),
        done: () => {
          this.change({ name: typed.trim() });
          this.typed = null;
        },
        leave: this.out(BODY),
      });
    }
    const catalog = draft && this.catalogs[draft.look.body];
    if (!draft || !catalog) {
      const failed = state === "failed";
      const box = { ...BODY, h: BODY.h * 0.5 };
      const line = failed
        ? "Les vêtements n’arrivent pas."
        : "On ouvre la malle…";
      return {
        title: "Votre personnage",
        items: [
          text(box, line, { size: 38, align: "center" }),
          ...(failed
            ? [
                button(
                  ...([cell(BODY, [1, 5], 3), "Réessayer"] as const),
                  () => void this.load(),
                  { tone: "main" },
                ),
              ]
            : []),
          this.out(cell(BODY, [1, 5], 4)),
        ],
      };
    }
    return {
      title: this.saving
        ? "On prend la photo…"
        : state === "failed"
          ? "Cette pièce n’arrive pas"
          : `${draft.name || "Sans nom"}${state === "loading" ? "…" : ""}`,
      items: [
        text({ ...BODY, x: 640, y: 40, w: 590, h: 60 }, TURN, {
          ...{ size: 24, tone: "soft" },
        }),
        ...this.tabs(catalog),
        ...this.choices(draft, catalog),
        ...this.foot(catalog),
      ],
    };
  }

  private full(): boolean {
    return loadCreations().length >= MOST_CREATIONS;
  }

  private asked({ title, line, yes, no, done }: Question): Sheet {
    const at = (i: number) => cell(BODY, [2, 5], i);
    return {
      title,
      items: [
        text({ ...BODY, h: BODY.h * 0.6 }, line, {
          ...{ size: 34, align: "center" },
        }),
        ...(no
          ? [
              button(at(8), no, () => (this.question = null), {
                tone: "back",
              }),
            ]
          : []),
        button(
          ...([at(9), yes] as const),
          () => {
            this.question = null;
            done?.();
          },
          { tone: "main" },
        ),
      ],
    };
  }

  private tabs(catalog: Catalog): readonly Item[] {
    const tabs = tabsOf(catalog);
    const parts = tabs.find((tab) => isIn(tab, this.step))?.parts ?? [];
    return [
      ...tabs.map((tab, i) =>
        button(
          ...([cell(ROWS.tabs, [tabs.length, 1], i, 12), tab.name] as const),
          () => this.turn(tab.id),
          { on: isIn(tab, this.step) },
        ),
      ),
      ...(parts.length > 1
        ? parts.map((part, i) =>
            button(
              cell(ROWS.parts, [parts.length, 1], i, 12),
              part.name,
              () => this.turn(part.id),
              { on: part.id === this.step },
            ),
          )
        : []),
    ];
  }

  private turn(step: Step): void {
    this.step = step;
    this.dyed = this.notches = null;
    this.free = false;
    this.mirror.frame(isHead(step));
    this.reveal();
  }

  /** La page de la pièce portée */
  private reveal(): void {
    const slot = slotOf(this.step);
    const look = this.draft?.look;
    const catalog = look && this.catalogs[look.body];
    if (slot && catalog) {
      const at = piecesFor(catalog, slot).indexOf(look.pieces[slot] ?? "");
      const first = isOptional(slot) ? 1 : 0;
      this.leaf = at < 0 ? 0 : Math.floor((at + first) / PER_PAGE);
    }
  }

  private choices(draft: Draft, catalog: Catalog): readonly Item[] {
    const slot = slotOf(this.step);
    return slot
      ? this.pieces(draft.look, slot, catalog)
      : this.step === "identite"
        ? this.identity(draft)
        : this.step === "silhouette"
          ? this.silhouette(draft.look, catalog)
          : this.attitude(draft.look);
  }

  private identity({ look, voice, name }: Draft): readonly Item[] {
    const bodies = BODY_IDS.filter((body) => this.catalogs[body]);
    const row = (i: number) => cell(ROWS.body, [1, 4], i);
    const at = (i: number) => cell(ROWS.body, [2, 4], i);
    const speak = (next: CastId) => {
      this.change({ voice: next });
      this.mirror.say(next);
    };
    const voiced = (by: number) => {
      const from = CASTS.indexOf(voice) + by + CASTS.length;
      speak(CASTS[from % CASTS.length]!);
    };
    return [
      ...bodies.map((body, i) =>
        button(
          ...([
            cell(row(0), [bodies.length, 1], i),
            BODIES[body].name,
          ] as const),
          () => this.embody(body),
          { on: body === look.body },
        ),
      ),
      button(at(2), name || "Sans nom", () => (this.typed = name), {
        more: "Changer son nom",
      }),
      button(at(3), "Un nom au hasard", () =>
        this.change({ name: randomName(look.body, name) }),
      ),
      ...stepper(
        ...([at(4), `Voix, ${voiceOf(voice).kind}`] as const),
        CAST[voice].name,
        (by) => voiced(by),
      ),
      ...stepper(at(5), "Plus vite", "De dix en dix", (by) => voiced(by * 10)),
      button(at(6), "Écouter sa voix", () => this.mirror.say(voice)),
      ...(this.made
        ? [button(at(7), "Supprimer", () => this.remove(this.made!))]
        : []),
    ];
  }

  private embody(body: BodyId): void {
    const { look, voice } = this.draft!;
    if (body !== look.body) {
      const from = this.catalogs[look.body];
      this.change({
        look: fitLook(look, body, this.catalogs[body]!, from),
        voice: defaultVoice(voice, look.body, body),
      });
    }
  }

  private silhouette(look: Look, catalog: Catalog): readonly Item[] {
    const at = (i: number) => cell(ROWS.body, [3, 4], i, 14);
    const shape = look.shape ?? {};
    const now = figureLike(shape);
    // (un uniforme d'école garde la poitrine du corps)
    const sage = !!catalog.pieces[look.pieces.tenue ?? ""]?.sage;
    return [
      ...stepper(at(0), "Silhouette", now?.name ?? "À vous", (by) => {
        const next = now ? turn(FIGURES, now, by) : FIGURES[0]!;
        this.restyle(figure(look, next.shape));
      }),
      ...MEASURES.flatMap((id, i) => {
        const notch = shape[id] ?? 0;
        return id === "poitrine" && sage
          ? [
              text(at(i + 1), "Poitrine : celle de l’uniforme", {
                ...{ size: 22, tone: "soft", align: "center" },
              }),
            ]
          : stepper(at(i + 1), MEASURE_NAMES[id], signed(notch), (by) => {
              const next = Math.min(NOTCH, Math.max(-NOTCH, notch + by));
              this.restyle(gauge(look, id, next), id);
            });
      }),
    ];
  }

  private attitude(look: Look): readonly Item[] {
    const at = (i: number) => cell(ROWS.body, [1, 3], i);
    const { pose = POSES[0], mood = MOODS[0], gait = null } = look;
    return [
      ...stepper(at(0), "Pose", POSE_NAMES[pose], (by) => {
        this.mirror.frame(false);
        this.restyle(strike(look, turn(POSES, pose, by)));
      }),
      ...stepper(at(1), "Humeur", MOOD_NAMES[mood], (by) => {
        this.mirror.frame(true);
        this.restyle(cheer(look, turn(MOODS, mood, by)));
      }),
      ...stepper(
        ...([at(2), "Course"] as const),
        gait ? GAIT_NAMES[gait] : "Ordinaire",
        (by) => {
          const next = trot(look, turn([null, ...GAITS], gait, by));
          this.mirror.frame(false);
          this.restyle(next);
          this.mirror.run(next.gait ?? usualGait(next));
        },
      ),
    ];
  }

  private pieces(look: Look, slot: Slot, catalog: Catalog): readonly Item[] {
    const [left, right] = split(ROWS.body, 0.62, 30);
    const grid = { ...left, h: left.h - 76 };
    const foot = { ...left, y: left.y + left.h - 62, h: 62 };
    const ids = piecesFor(catalog, slot);
    const all = [...(isOptional(slot) ? [null] : []), ...ids];
    const leaves = Math.ceil(all.length / PER_PAGE);
    const leaf = Math.min(this.leaf, Math.max(0, leaves - 1));
    const under = (slot === "haut" || slot === "bas") && look.pieces.tenue;
    const worn = under ? undefined : look.pieces[slot];
    const sealed = locks();
    const kept = this.made?.look.pieces[slot];
    const none = slot === "chapeau" ? "Aucun" : "Aucune";
    return [
      ...all.slice(leaf * PER_PAGE, (leaf + 1) * PER_PAGE).map((id, i) => {
        const at = cell(grid, [COLUMNS, 2], i, 12);
        const wearing = () => this.restyle(wear(look, slot, id));
        if (id === null) {
          return button(at, none, wearing, { on: !worn });
        }
        // (celle qu'un personnage porte déjà reste à lui)
        const trial = id === kept ? undefined : sealed.get(id);
        return button(at, catalog.pieces[id]!.nom, wearing, {
          ...{ image: `${partsOf(look.body)}/${id}.vignette.webp` },
          ...{ card: true, on: worn === id, off: !!trial },
          ...(trial && { more: `« ${trial.name} »` }),
        });
      }),
      ...(leaves > 1
        ? stepper(foot, "Page", `${leaf + 1} sur ${leaves}`, (by) => {
            this.leaf = (leaf + by + leaves) % leaves;
          })
        : []),
      ...this.colors(look, slot, catalog, right),
    ];
  }

  /** Les couleurs de la pièce portée, ou pourquoi elle ne se voit pas */
  private colors(
    look: Look,
    slot: Slot,
    catalog: Catalog,
    box: Box,
  ): readonly Item[] {
    if (isHidden(look, slot, catalog)) {
      const lines = (SLOT_HINTS[slot] ?? "Caché pour l’instant.").split(" : ");
      return lines.map((line, i) =>
        text(cell({ ...box, h: 160 }, [1, 3], i), line, {
          ...{ size: 24, tone: "gold", align: "center" },
        }),
      );
    }
    const ids = channelsOf(look, slot, catalog);
    const id = ids.find((one) => one === this.dyed) ?? ids[0];
    if (!id) {
      return [];
    }
    const names = colorNames(slot);
    const hex = colorOf(look, slot, id, catalog).toLowerCase();
    const dye = (next: string, gesture: string | null = null) =>
      this.restyle(paint(look, slot, id, next, catalog), gesture);
    const head = { ...box, h: 56 };
    const rest = { ...box, y: box.y + 70, h: box.h - 70 };
    const top = (i: number) => cell(head, [ids.length + 1, 1], i, 10);
    return [
      ...ids.map((one, i) =>
        button(top(i), names[one], () => this.aim(one), { on: one === id }),
      ),
      button(top(ids.length), "Libre", () => this.mix(), { on: this.free }),
      ...(this.free
        ? this.strips(hex, rest, (next) => dye(next, `${slot} ${id}`))
        : paletteOf(id, slot).map(([color], i) =>
            button(cell(rest, [6, 4], i, 10), "", () => dye(color), {
              ...{ color, on: color === hex },
            }),
          )),
    ];
  }

  private aim(id: Dyed): void {
    this.dyed = id;
    this.notches = null;
  }

  private mix(): void {
    this.free = !this.free;
    this.notches = null;
  }

  /** Teinte, éclat, clarté : trois rangées où viser */
  private strips(
    hex: string,
    box: Box,
    dye: (hex: string) => void,
  ): readonly Item[] {
    const { notches } = this;
    const now = notches && hexOf(notches) === hex ? notches : notchesOf(hex);
    return STRIPS.flatMap(({ key, stops }, row) =>
      stops.map((stop, i) => {
        const next = { ...now, [key]: stop };
        // (la teinte se montre vive, même sur une couleur pâle ou sombre)
        const color = hexOf(
          key === "hue" ? { hue: stop, vivid: 85, light: 55 } : next,
        );
        const at = cell(cell(box, [1, 3], row, 16), [stops.length, 1], i, 4);
        const on = near(stops, now[key]) === stop;
        return button(
          ...([at, ""] as const),
          () => {
            this.notches = next;
            dye(hexOf(next));
          },
          { color, on },
        );
      }),
    );
  }

  private foot(catalog: Catalog): readonly Item[] {
    const at = (i: number) => cell(ROWS.foot, [5, 1], i, 14);
    const { past, future } = this.history;
    const face = isFace(this.step);
    return [
      this.out(at(0)),
      button(at(1), "Annuler", () => this.travel(undo), {
        off: !past.length,
      }),
      button(at(2), "Rétablir", () => this.travel(redo), {
        off: !future.length,
      }),
      button(at(3), "Au hasard", () => this.shuffle(face, catalog), {
        more: face ? "Le visage" : "Tout, de la tête aux pieds",
      }),
      button(at(4), "Enregistrer", () => void this.save(), {
        ...{ tone: "main", off: this.saving },
      }),
    ];
  }

  private shuffle(face: boolean, catalog: Catalog): void {
    const { look } = this.draft!;
    const { pose = POSES[0], mood = MOODS[0], gait = null } = look;
    const next = face
      ? randomFace(look, catalog)
      : // (l'attitude reste)
        trot(strike(cheer(randomLook(look.body, catalog), mood), pose), gait);
    this.restyle(next);
    this.reveal();
  }

  private travel(way: typeof undo | typeof redo): void {
    const moved = this.draft && way(this.history, this.draft);
    if (!moved) {
      return;
    }
    this.history = moved.history;
    this.take(moved.now);
    // (l'autre corps n'a pas forcément cette partie : pas de barbe pour une femme)
    const steps = stepsOf(this.catalogs[moved.now.look.body]!);
    if (!steps.includes(this.step)) {
      this.turn("coiffure");
    }
    this.reveal();
  }

  private restyle(look: Look, gesture: string | null = null): void {
    this.change({ look }, gesture);
  }

  /** Un changement, qu'on pourra défaire ; ceux d'un même geste ne comptent qu'une fois */
  private change(part: Partial<Draft>, gesture: string | null = null): void {
    const now = this.draft!;
    const next = { ...now, ...part };
    if (!this.saving && !sameDraft(now, next)) {
      this.history = record(this.history, now, gesture);
      this.take(next);
    }
  }

  /** Il s'habille ainsi ; changer d'attitude ne recoud rien */
  private take(next: Draft): void {
    const before = this.draft?.look;
    const { look } = next;
    this.draft = next;
    this.mirror.live(look.pose ?? POSES[0], look.mood ?? MOODS[0]);
    if (!before || !sameOutfit(before, look) || this.state === "failed") {
      void this.dress(look);
    }
  }

  private async dress(look: Look): Promise<void> {
    const { visit } = this;
    this.state = "loading";
    try {
      if ((await this.mirror.wear(look)) && visit === this.visit) {
        this.state = "ready";
      }
    } catch (error) {
      this.fail(error, visit);
    }
  }

  private fail(error: unknown, visit: number): void {
    if (visit === this.visit) {
      console.error(error);
      this.state = "failed";
    }
  }

  /** Les corps qui existent, puis le personnage de départ */
  private async load(): Promise<void> {
    const visit = ++this.visit;
    this.state = "loading";
    this.mirror.frame(false);
    const found = await Promise.allSettled(
      BODY_IDS.map((body) => this.mirror.catalog(body)),
    );
    if (visit !== this.visit) {
      return;
    }
    found.forEach((one, i) => {
      if (one.status === "fulfilled" && isUsable(one.value)) {
        this.catalogs[BODY_IDS[i]!] = one.value;
      }
    });
    const { made } = this;
    const body = made?.look.body ?? BODY_IDS.find((one) => this.catalogs[one]);
    const catalog = body && this.catalogs[body];
    if (!catalog) {
      this.fail(new Error("Aucune pièce pour ce corps"), visit);
      return;
    }
    const look = made
      ? fitLook(made.look, body, catalog)
      : randomLook(body, catalog);
    this.first = {
      name: made?.name ?? randomName(body, ""),
      voice: made?.voice ?? BODIES[body].cast,
      look,
    };
    this.take(this.first);
  }

  private async save(): Promise<void> {
    const { draft, made, visit } = this;
    if (!draft) {
      return;
    }
    if (!made && this.full()) {
      this.question = FULL;
      return;
    }
    this.saving = true;
    const { name, voice, look } = draft;
    // (sans image, le personnage reste jouable : on l'enregistre quand même)
    const portrait = await this.mirror
      .portrait(look)
      .catch((error: unknown) => {
        console.error(error);
        return "";
      });
    if (visit !== this.visit) {
      return;
    }
    this.saving = false;
    const id = made?.id ?? newCreationId();
    const fallback = made?.name ?? `Perso ${loadCreations().length + 1}`;
    const kept = cleanName(name, fallback);
    if (putCreation({ ...{ id, voice, look, portrait }, name: kept })) {
      saveLoadout({ ...loadLoadout(), made: id });
      this.exit();
    } else {
      this.question = REFUSED;
    }
  }

  private remove({ id, name }: Creation): void {
    this.question = {
      title: `Supprimer ${name} ?`,
      line: "Ce personnage disparaîtra pour de bon.",
      ...{ yes: "Supprimer", no: "Garder" },
      done: () => {
        if (!dropCreation(id)) {
          this.question = { ...REFUSED, title: "Pas supprimé" };
          return;
        }
        const loadout = loadLoadout();
        if (loadout.made === id) {
          saveLoadout({ ...loadout, made: null });
        }
        this.exit();
      },
    };
  }

  private exit(): void {
    this.close();
    this.leave();
  }

  private out(at: Box) {
    return button(at, "Retour", () => this.back(), { tone: "back" });
  }
}

const TURN = "Stick droit, de côté : le tourner";

const sameOutfit = (a: Look, b: Look): boolean =>
  a.body === b.body &&
  a.pieces === b.pieces &&
  a.colors === b.colors &&
  a.fabrics === b.fabrics &&
  a.shape === b.shape;
