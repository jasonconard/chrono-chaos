import {
  ChangeDetectionStrategy,
  Component,
  input,
  output,
} from "@angular/core";
import { GAIT_NAMES, MOOD_NAMES, POSE_NAMES } from "../../game/look-names";
import { GAITS, type GaitId } from "../../sim/gait";
import { MOODS, type Mood, POSES, type Pose } from "../../sim/look";

/** Sa façon de se tenir et son air habituel, dans les menus ; sa course, en partie */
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
    <section class="wide">
      <h2 id="gait-title">Course</h2>
      <div role="group" aria-labelledby="gait-title">
        <button
          class="cut"
          type="button"
          [attr.aria-pressed]="gait() === null"
          (click)="paced.emit(null)"
        >
          Ordinaire
        </button>
        @for (id of gaits; track id) {
          <button
            class="cut"
            type="button"
            [attr.aria-pressed]="gait() === id"
            (click)="paced.emit(id)"
          >
            {{ gaitNames[id] }}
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
  readonly gait = input<GaitId | null>(null);
  readonly struck = output<Pose>();
  readonly cheered = output<Mood>();
  readonly paced = output<GaitId | null>();
  protected readonly gaits = GAITS;
  protected readonly gaitNames = GAIT_NAMES;
  protected readonly poses = POSES;
  protected readonly moods = MOODS;
  protected readonly poseNames = POSE_NAMES;
  protected readonly moodNames = MOOD_NAMES;
}
