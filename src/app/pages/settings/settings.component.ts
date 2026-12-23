import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
} from "@angular/core";
import { Router } from "@angular/router";
import { Settings, loadSettings, saveSettings } from "../../game/settings";
import { SettingsPanelComponent } from "../../hud/settings-panel.component";

@Component({
  selector: "app-settings",
  imports: [SettingsPanelComponent],
  template: `
    <main class="scene scene-dim">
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
