import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from "@angular/core";
import { Router, RouterLink } from "@angular/router";
import { Inbox } from "../../game/inbox";
import { hasQuest } from "../../craft/quests";
import { sayTarget } from "../../game/map-scores";
import { SHELF, type SavedMap } from "../../game/map-shelf";
import { MOST_PACKED, creditOf } from "../../game/parcel";
import { BackdropComponent } from "../../shared/backdrop.component";
import { IconComponent } from "../../shared/icon.component";
import { PadMenuDirective } from "../../shared/pad-menu.directive";
import {
  type Question,
  QuestionComponent,
} from "../../shared/question.component";
import { REFUSED } from "./refused";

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
  protected readonly creditOf = creditOf;
  private readonly shelf = inject(SHELF);
  private readonly inbox = inject(Inbox);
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

  /** Elle a un défi, prêt à tenter */
  protected tryable(map: SavedMap | null): boolean {
    return !!map?.plan && hasQuest(map.plan);
  }

  /** Le score à battre, seul : la place manque pour dire à qui */
  protected target(map: SavedMap): string {
    return sayTarget(map).split(" : ").at(-1)!;
  }

  /** Contre des bots, puis on revient à cette carte ; ou son défi */
  protected play(quest = false) {
    const { id } = this.chosen()!;
    const queryParams = {
      carte: id,
      ...(quest ? { defi: "oui" } : { retour: "editeur" }),
    };
    void this.router.navigate(["/jeu"], { queryParams });
  }

  protected edit() {
    const queryParams = { id: this.chosen()!.id };
    void this.router.navigate(["/editeur"], { queryParams });
  }

  protected share() {
    const queryParams = { id: this.chosen()!.id };
    void this.router.navigate(["/cartes/partager"], { queryParams });
  }

  /** Une carte reçue en fichier : on la montre avant de la garder */
  protected async open(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) {
      return;
    }
    // (juste de quoi voir qu'un fichier est trop gros, sans le lire en entier)
    const bytes = await file.slice(0, MOST_PACKED + 1).arrayBuffer();
    // (choisir deux fois le même fichier doit l'ouvrir deux fois)
    input.value = "";
    await this.inbox.open(new Uint8Array(bytes));
    void this.router.navigate(["/cartes/recue"]);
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
