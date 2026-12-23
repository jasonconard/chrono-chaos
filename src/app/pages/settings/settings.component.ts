import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
} from "@angular/core";
import { Router } from "@angular/router";
import { Settings, loadSettings, saveSettings } from "../../game/settings";
import { BackdropComponent } from "../../shared/backdrop.component";
import { SettingsPanelComponent } from "../../hud/settings-panel.component";

@Component({
  selector: "app-settings",
  imports: [BackdropComponent, SettingsPanelComponent],
  template: `
    <main class="scene">
      <app-backdrop />
      <app-settings-panel
        lab
        [settings]="settings()"
        (changed)="change($event)"
        (closed)="back()"
      />
    </main>
  `,
  styles: `
    main {
      display: grid;
      align-items: center;
    }

    app-settings-panel {
      position: relative;
    }
  `,
  host: { "(window:keydown.escape)": "back()" },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsComponent {
  protected readonly settings = signal(loadSettings());
  private readonly router = inject(Router);

  protected change(settings: Settings) {
    this.settings.set(settings);
    saveSettings(settings);
  }

  protected back() {
    void this.router.navigate(["/"]);
  }
}
