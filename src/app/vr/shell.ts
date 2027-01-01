import { openCraft } from "../game/craft";
import type { HudState } from "../game/hud-state";
import { type KeptScore, keepScore } from "../game/keep-score";
import { type MapQuest, questOf } from "../game/map-quests";
import { scoresOf } from "../game/map-scores";
import type { SavedMap, Shelf } from "../game/map-shelf";
import type { Outcome } from "../game/medals";
import { GameRuntime, type RuntimeOptions } from "../game/game-runtime";
import { loadLoadout } from "../game/loadout";
import { loadRules } from "../game/match-rules";
import { loadSettings } from "../game/settings";
import { PadEdges, stick } from "../input/gamepad";
import type { OnlineService } from "../net/online.service";
import type { Party } from "../net/play";
import {
  type CreatedRenderer,
  createRenderer,
} from "../render/renderer-factory";
import type { Cue } from "../shared/ui-feel";
import { DEFAULT_SET } from "../sim/armory";
import { Den } from "./den";
import { Headset, RATE } from "./headset";
import type { Report } from "./measures";
import { type Launch, Menu, type Playing, soloRules } from "./menu/menu";
import { ownRules } from "./menu/own-maps";
import { Model } from "./mirror";
import { Pointer } from "./menu/pointer";
import { Screen } from "./menu/screen";
import { type VrPrefs, loadPrefs, savePrefs } from "./prefs";
import { Wearer } from "./wearer";

/** B, et Y : revenir en arrière, ou ouvrir le menu */
const HIGH = 5;
/** La partie finie, le temps de voir ce qui s'est passé (s) */
const SAVOUR = 1.6;
/** Le temps de montrer « Chargement » avant que tout se fige (ms) */
const BREATH = 120;
const nothing = () => undefined;

export interface ShellParts {
  readonly canvas: HTMLCanvasElement;
  readonly online: OnlineService;
  /** La musique des menus */
  music(on: boolean): void;
  cue(name: Cue): void;
  /** Ses cartes, sur cet appareil */
  readonly shelf: Shelf;
  /** Une partie ou une visite est finie : ce qu'elle a mesuré */
  report(report: Report): void;
}

/**
 * Le casque, d'un bout à l'autre : une session et un moteur, des menus à la partie et au
 * salon, sans jamais repasser par la page.
 */
export class Shell {
  private session: XRSession | null = null;
  private wearer: Wearer | null = null;
  private readonly den = new Den();
  private readonly screen = new Screen();
  private readonly pointer = new Pointer();
  private readonly menu: Menu;
  /** Le personnage qu'on crée, debout dans l'antichambre */
  private readonly model: Model;
  private readonly edges = { left: new PadEdges(), right: new PadEdges() };
  private prefs = loadPrefs();
  private runtime: GameRuntime | null = null;
  private headset: Headset | null = null;
  private party: Party | null = null;
  /** Ce que montrerait l'écran : médaille à viser, infiltration, résultat */
  private hud: HudState | null = null;
  private maps: readonly SavedMap[] | null = null;
  /** Le défi de sa carte en cours, et son score une fois comparé aux siens */
  private quest: { readonly name: string; readonly goals: MapQuest } | null =
    null;
  private score: KeptScore | null = null;
  private tried: Outcome | null = null;
  /** Ce qu'on vient de lancer seul, pour recommencer */
  private last: Launch | null = null;
  /** Change à chaque ouverture : un chargement dépassé s'arrête */
  private opening = 0;
  /** Le panneau est devant soi */
  private open = true;
  /** Il faut le replacer devant les yeux */
  private lost = true;
  private clock: number | null = null;
  /** Depuis quand la partie est finie (s) */
  private since = 0;
  private gone = false;

  constructor(
    private readonly gpu: CreatedRenderer,
    private readonly parts: ShellParts,
  ) {
    this.model = new Model(gpu);
    this.den.rig.add(this.model.root);
    this.menu = new Menu({
      mirror: this.model,
      online: parts.online,
      playing: () => this.playing(),
      prefs: () => this.prefs,
      maps: () => this.maps,
      tune: (prefs) => this.tune(prefs),
      launch: (what) => void this.launch(what),
      resume: () => this.ask(false),
      again: () => this.again(),
      quit: () => this.quit(),
      exit: () => this.exit(),
    });
  }

  /** Le moteur, prêt avant d'entrer : la session s'ouvrira dans l'appui sur le bouton */
  static async create(parts: ShellParts): Promise<Shell> {
    // (WebGPU dans un casque est encore trop récent)
    const gpu = await createRenderer(parts.canvas, true);
    // (dit avant la première image : les matières en dépendent)
    gpu.renderer.shadowMap.enabled = true;
    const shell = new Shell(gpu, parts);
    void gpu.renderer.setAnimationLoop((now) => shell.frame(now));
    return shell;
  }

  /** Jusqu'à ce qu'on enlève le casque. `first` : ce qu'on ouvre tout de suite */
  async enter(session: XRSession, first: Launch | null): Promise<void> {
    const { xr } = this.gpu.renderer;
    const ended = new Promise<void>((resolve) =>
      session.addEventListener(
        "end",
        () => {
          this.leave();
          resolve();
        },
        { once: true },
      ),
    );
    this.prefs = loadPrefs();
    this.wearer = new Wearer(session);
    this.session = session;
    this.clock = null;
    session.addEventListener("visibilitychange", () =>
      this.runtime?.absent(session.visibilityState === "hidden"),
    );
    this.menu.reset();
    this.home();
    xr.enabled = true;
    await xr.setSession(session as never);
    xr.getReferenceSpace()?.addEventListener("reset", () => {
      this.headset?.recenter();
      this.lost = true;
    });
    // (ne jamais l'attendre, ni la demander avant : le Quest peut ne pas répondre, et resterait
    // sur ses trois points)
    if (session.supportedFrameRates?.includes(RATE)) {
      session.updateTargetFrameRate(RATE).catch(nothing);
    }
    if (first) {
      void this.launch(first);
    }
    await ended;
  }

  dispose(): void {
    this.gone = true;
    this.exit();
    this.leave();
    void this.gpu.renderer.setAnimationLoop(null);
    this.gpu.renderer.dispose();
  }

  private exit(): void {
    void this.session?.end().catch(nothing);
  }

  /** La session est finie : la partie aussi. Le groupe en ligne, lui, tient toujours. */
  private leave(): void {
    if (!this.session) {
      return;
    }
    this.session = null;
    this.menu.land();
    this.close();
    this.parts.music(false);
    this.gpu.renderer.xr.enabled = false;
  }

  /** L'antichambre, à l'accueil ou au salon */
  private home(): void {
    const { den, screen, pointer, wearer } = this;
    const { step } = this.parts.online.lobby();
    if (!wearer) {
      return;
    }
    const { left, right } = wearer.hands;
    den.rig.add(left, right, screen.mesh, pointer.root);
    if (step === "lobby") {
      this.menu.go("lobby");
    } else {
      this.menu.land();
    }
    void this.parts.shelf.all().then((maps) => (this.maps = maps), nothing);
    this.ask(true);
    this.parts.music(true);
  }

  private frame(now: number): void {
    const { session, wearer, gpu } = this;
    if (!session || !wearer || !gpu.renderer.xr.isPresenting) {
      return;
    }
    const dt = this.clock === null ? 0 : (now - this.clock) / 1000;
    this.clock = now;
    wearer.read(gpu.renderer);
    this.follow(dt);
    this.point(wearer);
    if (this.runtime) {
      this.play(this.runtime, now);
    } else {
      this.den.update(dt);
      const [steer = 0] = stick(wearer.held.right?.axes[2] ?? 0, 0);
      this.model.update(Math.min(dt, 0.1), this.screen.mesh, steer);
      gpu.renderer.render(this.den.scene, this.den.camera);
    }
  }

  /** Une image de la partie ; en panne, on revient aux menus au lieu de rester figé */
  private play(runtime: GameRuntime, now: number): void {
    try {
      runtime.tick(now);
    } catch (error) {
      console.error(error);
      // (three s'est arrêté au milieu d'une image : il dessinait peut-être une ombre)
      this.gpu.renderer.setRenderTarget(null);
      this.quit();
      if (this.menu.page !== "lobby") {
        this.menu.go("failed");
      }
    }
  }

  /** Ce qui arrive sans qu'on appuie : une partie du groupe, la fin, l'hôte parti */
  private follow(dt: number): void {
    const { runtime, menu } = this;
    const { online } = this.parts;
    if (online.ready()) {
      void this.join(online.take()!);
      return;
    }
    if (!runtime) {
      return;
    }
    if (runtime.online === "lost") {
      this.quit();
      return;
    }
    this.note();
    const over = runtime.ended !== null;
    this.since = over ? this.since + dt : 0;
    if (this.since > SAVOUR && menu.page !== "over") {
      menu.go("over");
      this.ask(true);
    } else if (!over && this.open && menu.page === "over") {
      // (l'hôte a relancé)
      this.ask(false);
    }
  }

  /** Le défi de sa carte est fini : son score se garde avec elle */
  private note(): void {
    const tried = this.hud?.tried ?? null;
    if (tried === this.tried) {
      return;
    }
    this.tried = tried;
    this.score = null;
    const { last, quest, parts } = this;
    if (tried && quest && last?.kind === "own") {
      void keepScore(parts.shelf, last.id, quest.goals, tried).then(
        (score) => (this.score = tried === this.tried ? score : this.score),
        nothing,
      );
    }
  }

  private point(wearer: Wearer): void {
    const { menu, screen, pointer, edges, parts, runtime } = this;
    const { left, right } = wearer.held;
    const y = left !== null && edges.left.update(left)(HIGH);
    const b = right !== null && edges.right.update(right)(HIGH);
    if (wearer.still) {
      pointer.reset();
      return;
    }
    if (!this.open) {
      if (y && runtime) {
        menu.go("pause");
        this.ask(true);
      }
      return;
    }
    if (this.lost) {
      this.lost = false;
      screen.stand(wearer.head, wearer.yaw);
      this.den.crown(screen.mesh);
    }
    if ((y || b) && menu.back()) {
      parts.cue("back");
    }
    if (!this.open) {
      return;
    }
    const button = pointer.step(wearer, screen, menu.sheet());
    if (button) {
      const { tone } = button;
      parts.cue(tone === "main" ? "go" : tone === "back" ? "back" : "tap");
      button.press();
    }
  }

  /** Ouvre ou ferme le panneau */
  private ask(on: boolean): void {
    const { screen, pointer, headset, runtime } = this;
    this.lost ||= on && !this.open;
    pointer.reset();
    this.open = on;
    screen.mesh.visible = on;
    pointer.root.visible = on;
    if (headset) {
      headset.asking = on;
      runtime?.hold(on);
    }
  }

  private playing(): Playing | null {
    const { runtime, party, last, hud, quest, score } = this;
    return (
      runtime && {
        trial: last?.kind === "trial" ? last.trial : null,
        ...{ result: hud?.result, tale: hud?.tale },
        ...{ quest, tried: hud?.tried, score },
        ...{ online: party !== null, host: party?.host ?? true },
        ...{ match: runtime.mode !== null, ranks: runtime.ended },
      }
    );
  }

  private tune(prefs: VrPrefs): void {
    this.prefs = prefs;
    savePrefs(prefs);
    this.headset?.refit(prefs);
    this.runtime?.apply(loadSettings());
    if (!this.runtime) {
      this.parts.music(true);
    }
  }

  private async launch(what: Launch): Promise<void> {
    const loadout = loadLoadout();
    this.last = what;
    await this.start(null, async () => {
      const alone = { party: null, craft: null, visit: null, rules: null };
      const plain = { ...alone, loadout, trial: null, quest: null };
      switch (what.kind) {
        case "range":
          return { ...plain, loadout: { ...loadout, set: DEFAULT_SET } };
        case "visit":
          return { ...plain, visit: what.map };
        case "trial":
          return { ...plain, trial: what.trial };
        case "own":
          return { ...plain, ...(await this.own(what.id, what.quest)) };
        case "solo":
          return {
            ...plain,
            rules: soloRules(loadRules(), loadout.map, this.prefs),
          };
      }
    });
  }

  /** Une de ses cartes, contre des bots ou avec son défi */
  private async own(
    id: string,
    wanted: boolean,
  ): Promise<Pick<RuntimeOptions, "craft" | "quest" | "rules">> {
    const map = await this.parts.shelf.find(id);
    const craft = map?.plan ? openCraft(id, map.plan) : null;
    if (!map || !craft?.plan.spawns.length) {
      throw new Error(`Carte introuvable ou vide : ${id}`);
    }
    const quest = wanted ? questOf(craft, scoresOf(map)?.rival ?? null) : null;
    this.quest = quest && { name: map.name, goals: quest };
    return {
      craft,
      quest,
      rules: ownRules(loadRules(), craft.plan, this.prefs),
    };
  }

  /** La partie que l'hôte vient de lancer : la même session, un autre monde */
  private async join(party: Party): Promise<void> {
    const { parcel } = party;
    this.last = null;
    await this.start(party, async () => ({
      ...{ party, visit: null, rules: null, loadout: loadLoadout() },
      ...{ trial: null, quest: null },
      craft: parcel && openCraft(parcel.key, parcel.plan),
    }));
  }

  private async start(
    party: Party | null,
    choose: () => Promise<
      Pick<
        RuntimeOptions,
        "party" | "craft" | "visit" | "loadout" | "rules" | "trial" | "quest"
      >
    >,
  ): Promise<void> {
    const { canvas, online } = this.parts;
    this.close();
    const opening = ++this.opening;
    this.party = party;
    this.home();
    this.menu.go("loading");
    const late = () => opening !== this.opening || !this.session || this.gone;
    await new Promise((next) => setTimeout(next, BREATH));
    try {
      if (late()) {
        return;
      }
      const chosen = await choose();
      if (late()) {
        return;
      }
      const { kind } = this.last ?? {};
      const runtime = await GameRuntime.start({
        ...{ canvas, surface: canvas, headset: this.gpu, forceWebGL: true },
        ...{ settings: loadSettings(), free: null },
        ...{ split: () => false, ...chosen },
        // (comme à l'écran : une partie compte, ni une visite ni l'entraînement)
        counts: party !== null || (kind !== "visit" && kind !== "range"),
        ...{ onStats: nothing, onStick: nothing },
        onHud: (hud) => {
          if (!late()) {
            this.hud = hud;
          }
        },
        onRadar: (blips) => this.headset?.blips(blips),
        onWatch: (signs) => this.headset?.watch(signs),
        onPress: nothing,
      });
      if (late()) {
        runtime.dispose();
        return;
      }
      this.runtime = runtime;
      this.headset = runtime.mount(
        (parts) => new Headset(this.wearer!, this.prefs, parts),
      );
      this.headset.rig.add(this.screen.mesh, this.pointer.root);
      this.parts.music(false);
      this.since = 0;
      this.ask(false);
    } catch (error) {
      console.error(error);
      if (!late()) {
        this.close();
        this.home();
        this.menu.go(online.lobby().step === "lobby" ? "lobby" : "failed");
      }
    }
  }

  /** La partie s'arrête, s'il y en a une */
  private close(): void {
    const { headset, runtime, party, screen, pointer, den } = this;
    this.opening++;
    if (headset) {
      this.parts.report(headset.report());
      // (le panneau survit à la carte)
      den.rig.add(screen.mesh, pointer.root);
    }
    this.headset = null;
    this.runtime = null;
    this.party = null;
    this.hud = this.quest = this.score = this.tried = null;
    runtime?.dispose();
    party?.leave();
  }

  private quit(): void {
    this.close();
    this.home();
  }

  private again(): void {
    const { runtime, party, last } = this;
    if (!runtime) {
      return;
    }
    // (au hasard, une autre carte ; en ligne, le groupe a pu changer)
    if (party && !this.parts.online.replay()) {
      return;
    }
    if (!party && last?.kind === "solo" && loadLoadout().map === null) {
      void this.launch(last);
      return;
    }
    runtime.restart();
    this.ask(false);
  }
}
