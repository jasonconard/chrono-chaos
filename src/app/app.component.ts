import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
} from "@angular/core";
import { RouterOutlet } from "@angular/router";
import { wakeGyro } from "./shared/gyro-access";
import { IncomingFiles } from "./shared/incoming";
import { LoaderService } from "./shared/loader.service";
import { LoadingComponent } from "./shared/loading.component";
import { MenuMusic } from "./shared/menu-music";
import { RotateHintComponent } from "./shared/rotate-hint.component";
import { fitScreen } from "./shared/screen-fit";
import { SideBySide } from "./shared/side-by-side";
import { StaticComponent } from "./shared/static.component";
import { UiFeel } from "./shared/ui-feel";
import { lockZoom } from "./shared/zoom-lock";

@Component({
  selector: "app-root",
  imports: [
    LoadingComponent,
    RouterOutlet,
    RotateHintComponent,
    StaticComponent,
  ],
  template: `
    <!-- (derrière le chargement, rien ne se choisit) -->
    <div [attr.inert]="loader.phase() === 'none' ? null : ''">
      <router-outlet />
    </div>
    <app-static /><app-loading /><app-rotate-hint />
  `,
  styles: `
    :host {
      position: fixed;
      inset: 0;
    }
    div {
      display: contents;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppComponent {
  protected readonly loader = inject(LoaderService);

  constructor() {
    // (écoute tous les menus dès le démarrage)
    inject(UiFeel);
    inject(MenuMusic);
    inject(IncomingFiles);
    void this.loader.start();
    inject(DestroyRef).onDestroy(wakeGyro());
    const { nativeElement } = inject<ElementRef<HTMLElement>>(ElementRef);
    inject(DestroyRef).onDestroy(fitScreen(nativeElement));
    inject(DestroyRef).onDestroy(lockZoom());
    inject(SideBySide).follow(nativeElement);
  }
}
