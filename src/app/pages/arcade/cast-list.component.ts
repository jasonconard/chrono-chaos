import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  signal,
} from "@angular/core";
import { MOST_CREATIONS, Creation } from "../../game/creations";
import { ERAS } from "../../game/eras";
import { FaceComponent } from "../../shared/face.component";
import { IconComponent } from "../../shared/icon.component";
import { CAST, CastId } from "../../sim/cast";
import { BODIES } from "../../sim/look";

interface Tile {
  /** Un personnage du jeu, ou le numéro d'un personnage créé */
  readonly id: string;
  readonly name: string;
  readonly cast: CastId;
  readonly made: string | null;
}

/**
 * Tout le monde, rangé par époque. La frise du haut suit la liste quand elle défile,
 * et y saute quand on la touche.
 */
@Component({
  selector: "app-cast-list",
  imports: [FaceComponent, IconComponent],
  template: `
    <nav class="eras" aria-label="Les époques">
      @for (group of groups(); track group.name) {
        <button
          class="slant"
          type="button"
          [attr.aria-current]="$index === at() ? 'step' : null"
          (click)="jump($index)"
        >
          {{ group.name }}
        </button>
      }
    </nav>
    <div class="cast" (scroll)="follow()">
      @for (group of groups(); track group.name) {
        <section>
          <h2>
            {{ group.title }}
            @if ($first) {
              <small>{{ creations().length }} sur {{ most }}</small>
            }
          </h2>
          <div class="tiles">
            @if ($first && creations().length < most) {
              <button class="cut new" type="button" (click)="create.emit()">
                <app-icon name="plus" /><span>Créer</span>
              </button>
            }
            @for (tile of group.tiles; track tile.id) {
              <button
                class="cut"
                type="button"
                [class.own]="tile.made"
                [attr.aria-pressed]="picked().includes(tile.id)"
                (click)="pick.emit(tile.id)"
              >
                <app-face [cast]="tile.cast" [made]="tile.made" />
                <span>{{ tile.name }}</span>
                @if (several() && picked().includes(tile.id)) {
                  <i><app-icon name="check" /></i>
                }
              </button>
            }
          </div>
        </section>
      }
    </div>
  `,
  styleUrl: "./cast-list.component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CastListComponent {
  readonly creations = input.required<readonly Creation[]>();
  readonly picked = input.required<readonly string[]>();
  /** On en coche plusieurs : une marque le montre */
  readonly several = input(false);
  readonly pick = output<string>();
  readonly create = output<void>();
  protected readonly most = MOST_CREATIONS;
  /** L'époque en haut de la liste */
  protected readonly at = signal(0);
  protected readonly groups = computed(() => [
    {
      ...{ name: "À vous", title: "Vos personnages" },
      tiles: this.creations().map(({ id, name, look }): Tile => ({
        ...{ id, name, made: id, cast: BODIES[look.body].cast },
      })),
    },
    ...ERAS.map(({ name, title, cast }) => ({
      ...{ name, title },
      tiles: cast.map((id): Tile => ({
        id,
        name: CAST[id].name,
        cast: id,
        made: null,
      })),
    })),
  ]);
  private readonly page =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    // (on arrive sur l'époque de celui qui est choisi)
    afterNextRender(() => {
      const picked = this.picked();
      const at = this.groups().findIndex(({ tiles }) =>
        tiles.some(({ id }) => picked.includes(id)),
      );
      this.jump(at < 0 ? 1 : at);
      this.page
        .querySelector(".cast [aria-pressed=true]")
        ?.scrollIntoView?.({ block: "nearest" });
    });
  }

  protected jump(at: number) {
    const { list, tops } = this.places();
    list.scrollTop = tops[at]!;
    this.at.set(at);
  }

  protected follow() {
    const { list, tops } = this.places();
    // (un peu d'avance : le titre n'a pas besoin de toucher le haut)
    const passed = tops.filter((top) => top <= list.scrollTop + 40);
    this.at.set(Math.max(0, passed.length - 1));
  }

  private places() {
    const list = this.page.querySelector<HTMLElement>(".cast")!;
    const tops = [...list.children].map(
      (group) => (group as HTMLElement).offsetTop,
    );
    return { list, tops };
  }
}
