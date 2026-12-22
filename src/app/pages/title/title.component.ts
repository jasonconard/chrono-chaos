import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { Router } from "@angular/router";
import { goImmersive } from "../../shared/immersive";
import { PwaInstallService } from "../../shared/pwa-install.service";

@Component({
  selector: "app-title",
  templateUrl: "./title.component.html",
  styleUrl: "./title.component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TitleComponent {
  protected readonly pwa = inject(PwaInstallService);
  private readonly router = inject(Router);

  protected play() {
    void goImmersive();
    void this.router.navigate(["/jeu"]);
  }
}
