import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  inject,
  input,
  output,
} from "@angular/core";
import { voiceOf } from "../../audio/voices";
import { IconComponent } from "../../shared/icon.component";
import { CAST, CASTS, type CastId } from "../../sim/cast";
import { BODIES, type BodyId } from "../../sim/look";

const VOICES = CASTS.map((id) => ({
  ...{ id, name: CAST[id].name, kind: voiceOf(id).kind },
}));

/** Le corps, la voix, et un nom au hasard */
@Component({
  selector: "app-identity",
  imports: [IconComponent],
  template: `
    <section>
      <h2 id="body-title">Corps</h2>
      <div class="options" role="group" aria-labelledby="body-title">
        @for (id of bodies(); track id) {
          <button
            class="slant"
            type="button"
            [attr.aria-pressed]="body() === id"
            (click)="embodied.emit(id)"
          >
            {{ names[id].name }}
          </button>
        }
      </div>
      <button class="button" type="button" (click)="drawn.emit()">
        <app-icon name="dice" />Un nom au hasard
      </button>
    </section>
    <section class="voices">
      <header>
        <h2 id="voice-title">Voix</h2>
        <button class="button" type="button" (click)="heard.emit()">
          <app-icon name="sound" />Écouter
        </button>
      </header>
      <div class="list" role="group" aria-labelledby="voice-title">
        @for (one of voices; track one.id) {
          <button
            class="cut"
            type="button"
            [attr.aria-pressed]="voice() === one.id"
            (click)="voiced.emit(one.id)"
          >
            {{ one.name }}<small>{{ one.kind }}</small>
          </button>
        }
      </div>
    </section>
  `,
  styleUrl: "./identity.component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IdentityComponent {
  readonly bodies = input.required<readonly BodyId[]>();
  readonly body = input.required<BodyId>();
  readonly voice = input.required<CastId>();
  readonly embodied = output<BodyId>();
  readonly drawn = output<void>();
  readonly voiced = output<CastId>();
  readonly heard = output<void>();
  protected readonly names = BODIES;
  protected readonly voices = VOICES;

  constructor() {
    const page = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    let block: ScrollLogicalPosition = "center";
    // (la voix choisie peut être tout en bas, et changer avec le corps)
    afterRenderEffect(() => {
      this.voice();
      page
        .querySelector(".list [aria-pressed=true]")
        ?.scrollIntoView?.({ block });
      block = "nearest";
    });
  }
}
