import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from "@angular/core";
import type { CameraLook } from "../game/hud-state";

/** Ce qu'une caméra ajoute à l'image : quatre coins, des lignes fines, et son rang */
@Component({
  selector: "app-camera-view",
  template: `
    @for (one of [look().at]; track one) {
      <span class="snow"></span>
    }
    <i></i><i></i><i></i><i></i>
    <p [attr.aria-label]="'Caméra ' + look().at + ' sur ' + look().of">
      <b></b>{{ label() }}
    </p>
  `,
  styleUrl: "./camera-view.component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CameraViewComponent {
  readonly look = input.required<CameraLook>();
  protected readonly label = computed(
    () => `CAM ${this.look().at}/${this.look().of}`,
  );
}
