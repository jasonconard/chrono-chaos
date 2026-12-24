import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from "@angular/core";
import type { Creation } from "../../game/creations";
import { FaceComponent } from "../../shared/face.component";
import { IconComponent } from "../../shared/icon.component";
import { CASTS, CastId } from "../../sim/cast";
import { BODIES } from "../../sim/look";

/** Les visages d'une troupe ; vide : un dé */
@Component({
  selector: "app-troop-faces",
  imports: [FaceComponent, IconComponent],
  template: `
    @for (one of faces(); track one.id) {
      <app-face [cast]="one.cast" [made]="one.made" />
    } @empty {
      <app-icon name="dice" />
    }
  `,
  styles: `
    :host {
      display: flex;
      justify-content: center;
      min-width: 0;
      overflow: hidden;
    }
    app-face {
      flex: 1 1 0;
      max-width: 33%;
      min-width: 0;
      height: 100%;
      background: none;
    }
    app-icon {
      align-self: center;
      color: var(--accent);
      font-size: 2rem;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TroopFacesComponent {
  readonly members = input.required<readonly string[]>();
  readonly creations = input<readonly Creation[]>([]);
  readonly most = input(4);
  protected readonly faces = computed(() =>
    this.members()
      .flatMap((id) => faceOfMember(id, this.creations()) ?? [])
      .slice(0, this.most()),
  );
}

export interface Member {
  readonly id: string;
  readonly cast: CastId;
  readonly made: string | null;
}

/** Nul : un personnage créé, effacé depuis */
export function faceOfMember(
  id: string,
  creations: readonly Creation[],
): Member | null {
  const cast = CASTS.find((one) => one === id);
  if (cast) {
    return { id, cast, made: null };
  }
  const own = creations.find((one) => one.id === id);
  return own ? { id, cast: BODIES[own.look.body].cast, made: id } : null;
}
