import {
  ChangeDetectionStrategy,
  Component,
  input,
  signal,
} from "@angular/core";
import type { Lobby } from "../net/online.service";
import { FaceComponent } from "../shared/face.component";
import { IconComponent } from "../shared/icon.component";
import { share } from "../shared/share";

export type Group = Extract<Lobby, { step: "lobby" }>;

/** Pendant la pause : le code du groupe, et où en est chacun */
@Component({
  selector: "app-group-card",
  imports: [FaceComponent, IconComponent],
  template: `
    <h2>Le groupe</h2>
    <div class="top">
      <p class="cells" [attr.aria-label]="'Code ' + group().code">
        <small aria-hidden="true">Code à donner</small>
        @for (letter of group().code; track $index) {
          <b aria-hidden="true">{{ letter }}</b>
        }
      </p>
      <button
        class="button"
        type="button"
        [attr.aria-label]="copied() ? 'Code copié' : 'Partager le code'"
        (click)="give()"
      >
        <app-icon [name]="copied() ? 'check' : 'share'" />
      </button>
    </div>
    <ul>
      @for (player of group().players; track $index) {
        <li>
          @if (player.cast; as cast) {
            <app-face [cast]="cast" [made]="player.made?.id ?? null" />
          } @else {
            <i aria-hidden="true">?</i>
          }
          <span>{{ player.name }}</span>
          <em [class.waits]="!player.playing">{{
            $index === 0
              ? "hôte"
              : player.playing
                ? "en jeu"
                : "au salon, joue la suivante"
          }}</em>
        </li>
      }
    </ul>
  `,
  styleUrl: "./group-card.component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GroupCardComponent {
  readonly group = input.required<Group>();
  protected readonly copied = signal(false);

  protected async give() {
    const how = await share(
      `Rejoins ma partie de Chrono Chaos avec le code ${this.group().code}`,
    );
    this.copied.set(how === "copied");
  }
}
