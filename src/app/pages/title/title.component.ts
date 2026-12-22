import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
} from "@angular/core";
import { Router, RouterLink } from "@angular/router";
import {
  LEVEL_NAMES,
  loadSettings,
  nextLevel,
  saveSettings,
} from "../../game/settings";
import { goImmersive } from "../../shared/immersive";
import { PadMenuDirective } from "../../shared/pad-menu.directive";
import { PwaInstallService } from "../../shared/pwa-install.service";

@Component({
  selector: "app-title",
  imports: [PadMenuDirective, RouterLink],
  templateUrl: "./title.component.html",
  styleUrl: "./title.component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TitleComponent {
  protected readonly pwa = inject(PwaInstallService);
  protected readonly levels = LEVEL_NAMES;
  protected readonly settings = signal(loadSettings());
  private readonly router = inject(Router);

  protected turnLevel() {
    const now = this.settings();
    this.settings.set({ ...now, level: nextLevel(now.level) });
    saveSettings(this.settings());
  }

  protected play(mode?: string) {
    void goImmersive();
    void this.router.navigate(["/jeu"], { queryParams: { mode } });
  }
}
