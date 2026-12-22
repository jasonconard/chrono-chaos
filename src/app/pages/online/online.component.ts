import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from "@angular/core";
import { Router, RouterLink } from "@angular/router";
import { CODE_LENGTH, cleanCode } from "../../net/code";
import { SEATS } from "../../net/config";
import { OnlineService } from "../../net/online.service";
import { goImmersive } from "../../shared/immersive";
import { PadMenuDirective } from "../../shared/pad-menu.directive";

const NAME = "fps-name";

const TROUBLES = {
  taken: "Ce code est déjà pris. Réessayez.",
  full: "Cette partie est complète.",
  nobody: "Aucune partie avec ce code. Vérifiez-le auprès de votre ami.",
  network: "Le serveur des parties ne répond pas. Vérifiez votre connexion.",
  link: "Impossible de joindre l'autre joueur. Réessayez.",
  version: "Vous n'avez pas la même version du jeu. Mettez-le à jour.",
  left: "L'hôte a fermé la partie.",
} as const;

/** Créer ou rejoindre une partie en ligne */
@Component({
  selector: "app-online",
  imports: [PadMenuDirective, RouterLink],
  templateUrl: "./online.component.html",
  styleUrl: "./online.component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OnlineComponent {
  protected readonly online = inject(OnlineService);
  protected readonly length = CODE_LENGTH;
  protected readonly name = signal(savedName());
  protected readonly code = signal("");
  protected readonly trouble = computed(() => {
    const lobby = this.online.lobby();
    return lobby.step === "idle" && lobby.trouble
      ? TROUBLES[lobby.trouble]
      : null;
  });
  protected readonly bots = computed(() => {
    const lobby = this.online.lobby();
    return lobby.step === "lobby" ? SEATS - lobby.names.length : 0;
  });

  constructor() {
    const router = inject(Router);
    effect(() => {
      if (this.online.lobby().step === "ready") {
        void router.navigate(["/jeu"], { queryParams: { mode: "en-ligne" } });
      }
    });
  }

  protected rename(event: Event) {
    this.name.set((event.target as HTMLInputElement).value);
    try {
      localStorage.setItem(NAME, this.name());
    } catch {
      // (stockage interdit : le nom vaut pour cette fois)
    }
  }

  protected type(event: Event) {
    const field = event.target as HTMLInputElement;
    field.value = cleanCode(field.value);
    this.code.set(field.value);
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

function savedName(): string {
  try {
    return localStorage.getItem(NAME) ?? "";
  } catch {
    return "";
  }
}
