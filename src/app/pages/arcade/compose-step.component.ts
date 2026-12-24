import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  input,
  output,
  signal,
} from "@angular/core";
import type { Creation } from "../../game/creations";
import {
  LONGEST_TROOP,
  MOST_MEMBERS,
  READY,
  Troop,
  loadTroops,
  putTroop,
} from "../../game/troops";
import { FaceComponent } from "../../shared/face.component";
import { IconComponent } from "../../shared/icon.component";
import { CAST } from "../../sim/cast";
import { CastListComponent } from "./cast-list.component";
import { TroopFacesComponent, faceOfMember } from "./troop-faces.component";

/** Une troupe à soi : jusqu'à douze personnages, les siens compris */
@Component({
  selector: "app-compose-step",
  imports: [
    CastListComponent,
    FaceComponent,
    IconComponent,
    TroopFacesComponent,
  ],
  template: `
    <header>
      <button
        class="button square"
        type="button"
        aria-label="Retour"
        (click)="left.emit()"
      >
        <app-icon name="back" />
      </button>
      <h1>Ma troupe</h1>
      <button
        class="button"
        type="button"
        [attr.aria-pressed]="basing()"
        (click)="basing.set(!basing())"
      >
        <app-icon name="copy" />Partir d’une troupe
      </button>
      <button
        class="button save"
        type="button"
        [disabled]="!members().length"
        (click)="save()"
      >
        <app-icon name="check" />Enregistrer
      </button>
    </header>
    <section class="cut">
      <label>
        <input
          type="text"
          autocomplete="off"
          placeholder="Ma troupe"
          aria-label="Nom de la troupe"
          [maxLength]="longest"
          [value]="name()"
          (input)="rename($event)"
        />
        <app-icon name="edit" />
      </label>
      <p>
        <b>{{ members().length }} sur {{ most }}</b> personnages
      </p>
      <div class="members">
        @for (one of faces(); track one.id) {
          <button
            class="cut"
            type="button"
            [attr.aria-label]="'Retirer ' + nameOf(one.id)"
            (click)="toggle(one.id)"
          >
            <app-face [cast]="one.cast" [made]="one.made" />
          </button>
        }
        @for (hole of holes(); track $index) {
          <i></i>
        }
      </div>
      @if (refused()) {
        <p class="trouble" role="alert">
          Impossible d’enregistrer sur cet appareil.
        </p>
      } @else {
        <p class="hint">S’il en manque, d’autres sont tirés au hasard.</p>
      }
    </section>
    @if (basing()) {
      <div class="bases">
        @for (troop of bases(); track troop.id) {
          <button class="cut" type="button" (click)="base(troop)">
            <app-troop-faces
              [members]="troop.members"
              [creations]="creations()"
            />
            <b>{{ troop.name }}</b>
          </button>
        }
      </div>
    } @else {
      <app-cast-list
        [several]="true"
        [creations]="creations()"
        [picked]="members()"
        (pick)="toggle($event)"
        (create)="create.emit()"
      />
    }
  `,
  styleUrl: "./compose-step.component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ComposeStepComponent implements OnInit {
  readonly creations = input.required<readonly Creation[]>();
  /** Le numéro de la troupe à modifier ; vide : une nouvelle */
  readonly troop = input("");
  readonly left = output<void>();
  /** Enregistrée, sous ce numéro */
  readonly saved = output<string>();
  readonly create = output<void>();
  protected readonly longest = LONGEST_TROOP;
  protected readonly most = MOST_MEMBERS;
  protected readonly name = signal("");
  protected readonly members = signal<readonly string[]>([]);
  protected readonly basing = signal(false);
  protected readonly refused = signal(false);
  protected readonly faces = computed(() =>
    this.members().flatMap((id) => faceOfMember(id, this.creations()) ?? []),
  );
  protected readonly holes = computed(() =>
    Array.from({ length: MOST_MEMBERS - this.faces().length }),
  );
  protected readonly bases = computed(() => [
    ...loadTroops().filter(({ id }) => id !== this.troop()),
    ...READY,
  ]);

  ngOnInit() {
    const known = loadTroops().find(({ id }) => id === this.troop());
    this.name.set(known?.name ?? "");
    // (un personnage créé, puis effacé, quitte aussi la troupe)
    this.members.set(this.present(known?.members ?? []));
  }

  protected nameOf(id: string) {
    const member = faceOfMember(id, this.creations())!;
    return member.made
      ? this.creations().find((one) => one.id === id)!.name
      : CAST[member.cast].name;
  }

  protected rename(event: Event) {
    this.name.set((event.target as HTMLInputElement).value);
  }

  protected toggle(id: string) {
    const now = this.members();
    if (now.includes(id)) {
      this.members.set(now.filter((one) => one !== id));
    } else if (now.length < MOST_MEMBERS) {
      this.members.set([...now, id]);
    }
  }

  protected base({ members }: Troop) {
    this.members.set(this.present(members));
    this.basing.set(false);
  }

  protected save() {
    const id = this.troop() || `t${Date.now().toString(36)}`;
    const name = this.name().trim() || "Ma troupe";
    if (putTroop({ id, name, members: this.members() })) {
      this.saved.emit(id);
    } else {
      this.refused.set(true);
    }
  }

  private present(members: readonly string[]) {
    return members.filter((id) => faceOfMember(id, this.creations()));
  }
}
