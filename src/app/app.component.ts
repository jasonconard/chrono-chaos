import { ChangeDetectionStrategy, Component } from "@angular/core";
import { RouterOutlet } from "@angular/router";
import { RotateHintComponent } from "./shared/rotate-hint.component";

@Component({
  selector: "app-root",
  imports: [RouterOutlet, RotateHintComponent],
  template: `<router-outlet /><app-rotate-hint />`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppComponent {}
