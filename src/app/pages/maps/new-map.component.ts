import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
  type WritableSignal,
} from "@angular/core";
import { Router, RouterLink } from "@angular/router";
import { type Blueprint, ERAS, type Era } from "../../craft/blueprint";
import { COPIES } from "../../craft/copies";
import { horizonOn } from "../../craft/rims";
import { SAMPLES, type SampleId } from "../../craft/samples";
import {
  SHELF,
  type SavedMap,
  newMapId,
  unusedName,
} from "../../game/map-shelf";
import { BackdropComponent } from "../../shared/backdrop.component";
import { IconComponent } from "../../shared/icon.component";
import { PadMenuDirective } from "../../shared/pad-menu.directive";
import {
  type Question,
  QuestionComponent,
} from "../../shared/question.component";
import { MAPS, MAP_IDS } from "../../sim/maps";
import { SOILS } from "../editor/labels";
import { ChoiceRowComponent } from "./choice-row.component";
import { REFUSED, UNREACHED } from "./refused";

const ABOUT = {
  petite: "Un bar et une grange",
  moyenne: "Un relais, étage et cave",
  grande: "Une ville et sa mine",
  tour: "Bureaux et ascenseur",
  mixte: "Un saloon sous des bureaux",
  chateau: "Herse, donjon et cachots",
  epoques: "Trois siècles empilés",
  villa: "Manoir, serre et labo",
  ruelle: "Banque, bar caché et toits",
  planete: "Bunker, vaisseau et grotte",
  karaoke: "Jeux, sushis et capsules",
  univers: "Les sept univers réunis",
} as const satisfies Partial<Record<SampleId, string>>;
type ModelId = keyof typeof ABOUT;
const MODELS = (Object.keys(ABOUT) as ModelId[]).map((id) => ({
  ...{ id, name: SAMPLES[id].name },
}));
/** Celles du jeu, dans leur ordre */
const OFFICIAL = MAP_IDS.map((id) => ({
  ...{ id, name: MAPS[id].name, photo: `assets/menu/maps/${id}.webp` },
}));
/** Le côté du terrain (m) */
const [LEAST, MOST] = [20, 80];

/** D'où part une nouvelle carte : un terrain vide, un modèle, le hasard, une carte du jeu ou une des siennes */
@Component({
  selector: "app-new-map",
  imports: [
    BackdropComponent,
    ChoiceRowComponent,
    IconComponent,
    PadMenuDirective,
    QuestionComponent,
    RouterLink,
  ],
  templateUrl: "./new-map.component.html",
  styleUrls: [
    "./page.scss",
    "../../shared/gauge.scss",
    "./new-map.component.scss",
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NewMapComponent {
  protected readonly from = signal<"blank" | "model" | "copy">("blank");
  protected readonly models = MODELS;
  protected readonly model = signal<ModelId>("petite");
  protected readonly about = computed(() => ABOUT[this.model()]);
  protected readonly soils = ERAS.map((id) => ({ id, name: SOILS[id].name }));
  protected readonly soil = signal<Era>("town");
  protected readonly least = LEAST;
  protected readonly limit = MOST;
  protected readonly wide = signal(40);
  protected readonly long = signal(40);
  protected readonly gauges = [
    { name: "Largeur", at: this.wide },
    { name: "Longueur", at: this.long },
  ];
  /** Celles de l'appareil qu'on sait relire */
  private readonly mine = signal<readonly SavedMap[]>([]);
  /** Ce qui se copie : celles du jeu, puis celles de l'appareil */
  protected readonly sources = computed(() => [...OFFICIAL, ...this.mine()]);
  private readonly picked = signal<string>(OFFICIAL[0]!.id);
  protected readonly chosen = computed(() =>
    this.sources().find(({ id }) => id === this.picked())!,
  );
  protected readonly asking = signal<Question | null>(null);
  private readonly shelf = inject(SHELF);
  private readonly router = inject(Router);
  private making = false;

  constructor() {
    void this.shelf
      .all()
      .then((maps) => this.mine.set(maps.filter(({ plan }) => plan)));
  }

  protected slide(at: WritableSignal<number>, { target }: Event) {
    at.set((target as HTMLInputElement).valueAsNumber);
  }

  protected pick(id: string) {
    this.picked.set(id);
  }

  protected async create() {
    // (une carte du jeu prend le temps de se télécharger)
    if (this.making) {
      return;
    }
    this.making = true;
    const made = await (this.from() === "copy" ? this.copy() : this.start());
    this.making = false;
    if (typeof made !== "string") {
      this.asking.set(made);
      return;
    }
    const queryParams = { id: made };
    void this.router.navigate(["/editeur"], { queryParams, replaceUrl: true });
  }

  protected back() {
    if (this.asking()) {
      this.asking.set(null);
    } else {
      void this.router.navigate(["/cartes"]);
    }
  }

  /** (elle garde son auteur, si elle vient d'un autre joueur) */
  private async copy(): Promise<string | Question> {
    const { id, name } = this.chosen();
    const official = MAP_IDS.find((one) => one === id);
    if (!official) {
      return (await this.shelf.copy(id))?.id ?? REFUSED;
    }
    const plan = await COPIES[official]().catch(() => null);
    return plan ? this.keep(plan, `${name} bis`) : UNREACHED;
  }

  private start(): Promise<string> {
    if (this.from() === "model") {
      const plan = SAMPLES[this.model()];
      return this.keep(plan, plan.name);
    }
    const soil = this.soil();
    return this.keep(
      {
        ...{ version: 1, halls: [], spawns: [], arms: [] },
        ground: { x: 0, z: 0, w: this.wide(), d: this.long() },
        // (celui d'une carte neuve ne s'écrit pas)
        ...(soil === "town" ? {} : { mood: { horizon: horizonOn(soil) } }),
      },
      "Ma carte",
    );
  }

  /** L'enregistre sous ce nom, ou le premier numéro libre derrière */
  private async keep(
    from: Omit<Blueprint, "name">,
    wanted: string,
  ): Promise<string> {
    const name = unusedName(wanted, await this.shelf.all());
    const id = newMapId();
    // (si l'appareil refuse, la carte dure le temps de la page : l'éditeur le dira)
    await this.shelf.put({
      ...{ id, name, plan: { ...from, name }, photo: "" },
      ...{ touched: Date.now(), before: null },
    });
    return id;
  }
}
