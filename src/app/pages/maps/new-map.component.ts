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
import { SOILS } from "../editor/labels";
import { ChoiceRowComponent } from "./choice-row.component";
import { REFUSED } from "./refused";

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
  univers: "Un rond-point, six univers",
} as const satisfies Partial<Record<SampleId, string>>;
type ModelId = keyof typeof ABOUT;
const MODELS = (Object.keys(ABOUT) as ModelId[]).map((id) => ({
  ...{ id, name: SAMPLES[id].name },
}));
/** Le côté du terrain (m) */
const [LEAST, MOST] = [20, 80];

/** D'où part une nouvelle carte : un terrain vide, un modèle, le hasard, ou une des siennes */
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
  protected readonly from = signal<"blank" | "model" | "mine">("blank");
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
  /** Celles de l'appareil qu'on sait relire ; nulles tant qu'on ne les a pas lues */
  protected readonly mine = signal<readonly SavedMap[] | null>(null);
  private readonly picked = signal<string | null>(null);
  protected readonly chosen = computed(() => {
    const mine = this.mine() ?? [];
    return mine.find(({ id }) => id === this.picked()) ?? mine[0] ?? null;
  });
  protected readonly asking = signal<Question | null>(null);
  private readonly shelf = inject(SHELF);
  private readonly router = inject(Router);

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
    const id = await (this.from() === "mine" ? this.copy() : this.start());
    if (id === null) {
      this.asking.set(REFUSED);
      return;
    }
    const queryParams = { id };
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
  private async copy(): Promise<string | null> {
    return (await this.shelf.copy(this.chosen()!.id))?.id ?? null;
  }

  private async start(): Promise<string> {
    const soil = this.soil();
    const from: Omit<Blueprint, "name"> & { name?: string } =
      this.from() === "model"
        ? SAMPLES[this.model()]
        : {
            ...{ version: 1, halls: [], spawns: [], arms: [] },
            ground: { x: 0, z: 0, w: this.wide(), d: this.long() },
            // (celui d'une carte neuve ne s'écrit pas)
            ...(soil === "town" ? {} : { mood: { horizon: soil } }),
          };
    const name = unusedName(from.name ?? "Ma carte", await this.shelf.all());
    const id = newMapId();
    // (si l'appareil refuse, la carte dure le temps de la page : l'éditeur le dira)
    await this.shelf.put({
      ...{ id, name, plan: { ...from, name }, photo: "" },
      ...{ touched: Date.now(), before: null },
    });
    return id;
  }
}
