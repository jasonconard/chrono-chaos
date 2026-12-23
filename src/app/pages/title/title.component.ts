import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { Router, RouterLink } from "@angular/router";
import { loadLoadout } from "../../game/loadout";
import { MODE_NAMES, loadRules } from "../../game/match-rules";
import { BackdropComponent } from "../../shared/backdrop.component";
import { IconComponent } from "../../shared/icon.component";
import { goImmersive } from "../../shared/immersive";
import { PadMenuDirective } from "../../shared/pad-menu.directive";
import { PortalComponent } from "../../shared/portal.component";
import { PwaInstallService } from "../../shared/pwa-install.service";
import { CAST, CastId } from "../../sim/cast";
import { MAPS } from "../../sim/maps";

/** Ceux qui l'entourent : les deux premiers qui ne sont pas lui */
const FRIENDS: readonly CastId[] = ["goro", "nyx", "rosa"];

@Component({
  selector: "app-title",
  imports: [
    BackdropComponent,
    IconComponent,
    PadMenuDirective,
    PortalComponent,
    RouterLink,
  ],
  templateUrl: "./title.component.html",
  styleUrl: "./title.component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TitleComponent {
  protected readonly pwa = inject(PwaInstallService);
  protected readonly loadout = loadLoadout();
  protected readonly role = this.loadout.cast && CAST[this.loadout.cast];
  protected readonly mode = MODE_NAMES[loadRules().mode];
  protected readonly map = this.loadout.map
    ? MAPS[this.loadout.map].name
    : "au hasard";
  /** Le tien en dernier : il est devant */
  protected readonly troupe: readonly CastId[] = [
    ...FRIENDS.filter((id) => id !== this.loadout.cast).slice(0, 2),
    this.loadout.cast ?? "cowboy",
  ];
  private readonly router = inject(Router);

  protected play(mode?: string) {
    void goImmersive();
    void this.router.navigate(["/jeu"], { queryParams: { mode } });
  }
}
