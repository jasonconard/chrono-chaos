import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { RouterOutlet } from "@angular/router";
import { IncomingFiles } from "./shared/incoming";
import { MenuMusic } from "./shared/menu-music";
import { RotateHintComponent } from "./shared/rotate-hint.component";
import { StaticComponent } from "./shared/static.component";
import { UiFeel } from "./shared/ui-feel";

@Component({
  selector: "app-root",
  imports: [RouterOutlet, RotateHintComponent, StaticComponent],
  template: `<router-outlet /><app-static /><app-rotate-hint />`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppComponent {
  constructor() {
    // (écoute tous les menus dès le démarrage)
    inject(UiFeel);
    inject(MenuMusic);
    inject(IncomingFiles);
  }
}
