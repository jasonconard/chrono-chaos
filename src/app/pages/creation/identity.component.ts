import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  inject,
  input,
  output,
} from "@angular/core";
import { voiceOf } from "../../audio/voices";
import { LONGEST_NAME } from "../../game/creations";
import { typedName } from "../../game/look-draft";
import { IconComponent } from "../../shared/icon.component";
import { CAST, CASTS, type CastId } from "../../sim/cast";
import { BODIES, type BodyId } from "../../sim/look";

const VOICES = CASTS.map((id) => ({
  ...{ id, name: CAST[id].name, kind: voiceOf(id).kind },
}));

/** Le corps, le nom et la voix */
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
      <h2 id="name-title">Nom</h2>
      <div class="name">
        <input
          type="text"
          aria-labelledby="name-title"
          autocomplete="off"
          spellcheck="false"
          enterkeyhint="done"
          [maxLength]="longest"
          [placeholder]="fallback()"
          [value]="name()"
          (input)="type($event)"
          (change)="type($event)"
          (keydown.enter)="leave($event)"
        />
        <button
          class="button"
          type="button"
          aria-label="Un nom au hasard"
          (click)="drawn.emit()"
        >
          <app-icon name="dice" />
        </button>
      </div>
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
  readonly name = input.required<string>();
  /** Le nom gardé si on n'en tape pas */
  readonly fallback = input.required<string>();
  readonly voice = input.required<CastId>();
  readonly embodied = output<BodyId>();
  readonly named = output<string>();
  readonly drawn = output<void>();
  readonly voiced = output<CastId>();
  readonly heard = output<void>();
  protected readonly names = BODIES;
  protected readonly voices = VOICES;
  protected readonly longest = LONGEST_NAME;

  constructor() {
    const page = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    // (la voix choisie peut être tout en bas de la liste)
    afterNextRender(() =>
      page
        .querySelector(".list [aria-pressed=true]")
        ?.scrollIntoView?.({ block: "center" }),
    );
  }

  protected type(event: Event) {
    const field = event.target as HTMLInputElement;
    // (un accent en cours de frappe : on attend la lettre entière)
    if ((event as InputEvent).isComposing) {
      return;
    }
    const name = typedName(field.value);
    if (name !== field.value) {
      field.value = name;
    }
    this.named.emit(name);
  }

  protected leave(event: Event) {
    (event.target as HTMLInputElement).blur();
  }
}
