import {
  ChangeDetectionStrategy,
  Component,
  input,
  output,
} from "@angular/core";
import { MOODS, type Mood, POSES, type Pose } from "../../sim/look";

const POSE_NAMES: Readonly<Record<Pose, string>> = {
  ...{ detendue: "Détendue", fiere: "Fière", bagarreuse: "Bagarreuse" },
  ...{ timide: "Timide", heroique: "Héroïque", nonchalante: "Nonchalante" },
};
const MOOD_NAMES: Readonly<Record<Mood, string>> = {
  ...{ neutre: "Neutre", joie: "Joyeuse", colere: "Fâchée" },
  ...{ surprise: "Surprise", clin: "Complice", moue: "Boudeuse" },
};

/** Sa façon de se tenir et son air habituel, dans les menus et à la fin des parties */
@Component({
  selector: "app-attitude",
  template: `
    <section>
      <h2 id="pose-title">Pose</h2>
      <div role="group" aria-labelledby="pose-title">
        @for (id of poses; track id) {
          <button
            class="cut"
            type="button"
            [attr.aria-pressed]="pose() === id"
            (click)="struck.emit(id)"
          >
            {{ poseNames[id] }}
          </button>
        }
      </div>
    </section>
    <section>
      <h2 id="mood-title">Humeur</h2>
      <div role="group" aria-labelledby="mood-title">
        @for (id of moods; track id) {
          <button
            class="cut"
            type="button"
            [attr.aria-pressed]="mood() === id"
            (click)="cheered.emit(id)"
          >
            {{ moodNames[id] }}
          </button>
        }
      </div>
    </section>
  `,
  styleUrl: "./attitude.component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AttitudeComponent {
  readonly pose = input.required<Pose>();
  readonly mood = input.required<Mood>();
  readonly struck = output<Pose>();
  readonly cheered = output<Mood>();
  protected readonly poses = POSES;
  protected readonly moods = MOODS;
  protected readonly poseNames = POSE_NAMES;
  protected readonly moodNames = MOOD_NAMES;
}
