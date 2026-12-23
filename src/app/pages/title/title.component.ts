import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { Router, RouterLink } from "@angular/router";
import { loadLoadout } from "../../game/loadout";
import { loadSettings } from "../../game/settings";
import { WEAPON_NAMES } from "../../game/weapon-names";
import { IconComponent } from "../../shared/icon.component";
import { goImmersive } from "../../shared/immersive";
import { PadMenuDirective } from "../../shared/pad-menu.directive";
import { PwaInstallService } from "../../shared/pwa-install.service";
import { CAST } from "../../sim/cast";
import { MAPS } from "../../sim/maps";

const LEVELS = { easy: "facile", normal: "normale", hard: "difficile" };

@Component({
  selector: "app-title",
  imports: [IconComponent, PadMenuDirective, RouterLink],
  templateUrl: "./title.component.html",
  styleUrl: "./title.component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TitleComponent {
  protected readonly pwa = inject(PwaInstallService);
  protected readonly level = LEVELS[loadSettings().level];
  protected readonly loadout = loadLoadout();
  protected readonly role = this.loadout.cast && CAST[this.loadout.cast];
  protected readonly map = this.loadout.map
    ? MAPS[this.loadout.map].name
    : "carte au hasard";
  protected readonly names = WEAPON_NAMES;
  private readonly router = inject(Router);

  protected play(mode?: string) {
    void goImmersive();
    void this.router.navigate(["/jeu"], { queryParams: { mode } });
  }
}
