import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from "@angular/core";
import type { Line, Notice, Part } from "../game/hud-state";

/** Au-delà, un message en grand passerait sur le radar (caractères) */
const LONG = 50;
/** Une grosse annonce plus courte que ça s'écrit en énorme (caractères) */
const HUGE = 32;

/** Sous le score : qui a eu qui en petit, puis le message en grand. Rien ne bouge. */
@Component({
  selector: "app-news",
  template: `
    @if (line(); as line) {
      @for (one of [line]; track one.id) {
        <p class="line">
          @for (part of one.parts; track $index) {
            <span
              [class]="part.side ?? ''"
              [class.name]="part.side !== undefined"
              >{{ part.text }}</span
            >
          }
        </p>
      }
    }
    @if (notice(); as notice) {
      @for (n of [notice]; track n.id) {
        <p
          class="notice"
          [class.long]="n.text.length > LONG"
          [class.big]="n.big"
          [class.huge]="huge()"
          [class.held]="n.held"
          role="status"
        >
          @for (part of parts(); track $index) {
            <span
              [class]="part.side ?? ''"
              [class.name]="part.side !== undefined"
              >{{ part.text }}</span
            >
          }
          @if (n.gain; as gain) {
            {{ " " }}<b [class.loss]="gain < 0">{{ signed(gain) }} s</b>
          }
        </p>
      }
    }
  `,
  styleUrl: "./news.component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NewsComponent {
  readonly notice = input<Notice | null>(null);
  readonly line = input<Line | null>(null);

  protected readonly LONG = LONG;
  protected readonly huge = computed(() => {
    const notice = this.notice();
    return notice?.big === true && notice.text.length <= HUGE;
  });
  protected readonly parts = computed((): readonly Part[] => {
    const notice = this.notice();
    return notice?.parts ?? [{ text: notice?.text ?? "" }];
  });
  protected readonly signed = (gain: number): string =>
    gain < 0 ? `−${-gain}` : `+${gain}`;
}
