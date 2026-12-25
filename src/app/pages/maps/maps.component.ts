import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from "@angular/core";
import { Router, RouterLink } from "@angular/router";
import { SHELF, type SavedMap } from "../../game/map-shelf";
import { BackdropComponent } from "../../shared/backdrop.component";
import { IconComponent } from "../../shared/icon.component";
import { PadMenuDirective } from "../../shared/pad-menu.directive";
import {
  type Question,
  QuestionComponent,
} from "../../shared/question.component";

const REFUSED: Question = {
  title: "Pas enregistré",
  text: "Cet appareil a refusé l’enregistrement : son stockage est plein ou bloqué.",
  yes: "Compris",
};
const DAY = new Intl.DateTimeFormat("fr", { day: "numeric", month: "long" });

/** Les cartes gardées sur l'appareil */
@Component({
  selector: "app-maps",
  imports: [
    BackdropComponent,
    IconComponent,
    PadMenuDirective,
    QuestionComponent,
    RouterLink,
  ],
  templateUrl: "./maps.component.html",
  styleUrls: ["./page.scss", "./maps.component.scss"],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MapsComponent {
  /** Nul : on ne sait pas encore */
  protected readonly maps = signal<readonly SavedMap[] | null>(null);
  protected readonly picked = signal<string | null>(null);
  /** (la plus récente, tant qu'on n'a rien touché) */
  protected readonly chosen = computed(() => {
    const maps = this.maps() ?? [];
    return maps.find(({ id }) => id === this.picked()) ?? maps[0] ?? null;
  });
  protected readonly asking = signal<Question | null>(null);
  private readonly shelf = inject(SHELF);
  private readonly router = inject(Router);

  constructor() {
    void this.read();
  }

  protected count(many: number): string {
    return many === 0
      ? "Rien sur cet appareil"
      : `${many} ${many > 1 ? "cartes" : "carte"} sur cet appareil`;
  }

  protected when({ touched }: SavedMap): string {
    const day = DAY.format(touched);
    return day === DAY.format(Date.now()) &&
      Date.now() - touched < 2 * 86_400_000
      ? "Modifiée aujourd’hui"
      : `Modifiée le ${day}`;
  }

  /** (la partie finie, on revient à cette carte) */
  protected play() {
    const queryParams = { carte: this.chosen()!.id, retour: "editeur" };
    void this.router.navigate(["/jeu"], { queryParams });
  }

  protected edit() {
    const queryParams = { id: this.chosen()!.id };
    void this.router.navigate(["/editeur"], { queryParams });
  }

  protected async copy() {
    const made = await this.shelf.copy(this.chosen()!.id);
    if (made) {
      this.picked.set(made.id);
      await this.read();
    } else {
      this.asking.set(REFUSED);
    }
  }

  protected askDrop() {
    this.asking.set({
      title: "Supprimer cette carte ?",
      text: `« ${this.chosen()!.name} » disparaîtra de cet appareil. On ne pourra pas la retrouver.`,
      ...{ yes: "Supprimer", no: "Garder" },
    });
  }

  /** (seule la suppression attend un oui) */
  protected async answer(yes: boolean) {
    const drop = yes && this.asking()?.no;
    this.asking.set(null);
    if (drop) {
      const gone = await this.shelf.drop(this.chosen()!.id);
      await this.read();
      if (!gone) {
        this.asking.set(REFUSED);
      }
    }
  }

  protected back() {
    if (this.asking()) {
      this.asking.set(null);
    } else {
      void this.router.navigate(["/"]);
    }
  }

  private async read() {
    this.maps.set(await this.shelf.all());
  }
}
