import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { Router, RouterLink } from "@angular/router";
import { findCreation, portraitOf } from "../../game/creations";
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
  private readonly made = findCreation(this.loadout.made);
  protected readonly role = this.made
    ? { name: this.made.name, era: "Créé par vous" }
    : this.loadout.cast && CAST[this.loadout.cast];
  protected readonly mode = MODE_NAMES[loadRules().mode];
  protected readonly map = this.loadout.map
    ? MAPS[this.loadout.map].name
    : "au hasard";
  /** Le tien en dernier : il est devant */
  protected readonly troupe: readonly string[] = [
    ...FRIENDS.filter((id) => this.made || id !== this.loadout.cast)
      .slice(0, 2)
      .map((id) => portraitOf(id, null)),
    portraitOf(this.loadout.cast ?? "cowboy", this.made?.id ?? null),
  ];
  private readonly router = inject(Router);

  protected play(mode?: string) {
    void goImmersive();
    void this.router.navigate(["/jeu"], { queryParams: { mode } });
  }
}
