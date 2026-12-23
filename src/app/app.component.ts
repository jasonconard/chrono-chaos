import { ChangeDetectionStrategy, Component } from "@angular/core";
import { RouterOutlet } from "@angular/router";
import { RotateHintComponent } from "./shared/rotate-hint.component";
import { StaticComponent } from "./shared/static.component";

@Component({
  selector: "app-root",
  imports: [RouterOutlet, RotateHintComponent, StaticComponent],
  template: `<router-outlet /><app-static /><app-rotate-hint />`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppComponent {}
