import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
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
import { UiFeel } from "../../shared/ui-feel";
import { CAST, CastId } from "../../sim/cast";
import { BODIES } from "../../sim/look";

interface Tile {
  /** Un personnage du jeu, ou le numéro d'un personnage créé */
  readonly id: string;
  readonly name: string;
  readonly cast: CastId;
  readonly made: string | null;
}

const still = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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
          type="button"
          [attr.aria-current]="$index === at() ? 'step' : null"
          (click)="jump($index)"
        >
          {{ group.name }}
        </button>
      }
      @if (cursor(); as at) {
        <i
          class="cursor"
          [style.width.px]="at.width"
          [style.left.px]="at.left"
        ></i>
      }
    </nav>
    <div
      class="cast"
      (scroll)="follow()"
      (scrollend)="gliding = null"
      (pointerdown)="gliding = null"
      (wheel)="gliding = null"
    >
      @for (group of groups(); track group.name) {
        <section>
          <h2>
            {{ group.title }}
            @if ($first) {
              <small>{{ creations().length }} sur {{ most }}</small>
            }
          </h2>
          <div class="tiles">
            @if ($first && creates() && creations().length < most) {
              <button class="cut new" type="button" (click)="create.emit()">
                <app-icon name="plus" /><span>Créer</span>
              </button>
            }
            @for (tile of group.tiles; track tile.id) {
              <button
                class="cut"
                type="button"
                [class.own]="tile.made"
                [class.sealed]="locked().has(tile.id)"
                [attr.aria-pressed]="picked().includes(tile.id)"
                (click)="pick.emit(tile.id)"
              >
                <app-face [cast]="tile.cast" [made]="tile.made" />
                @if (locked().has(tile.id)) {
                  <i class="lock"><app-icon name="lock" /></i>
                  <span>À débloquer</span>
                } @else {
                  <span>{{ tile.name }}</span>
                }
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
  /** Ceux qu'il faut encore gagner : une silhouette, sans son nom */
  readonly locked = input<ReadonlyMap<string, unknown>>(new Map());
  /** On peut en créer un d'ici */
  readonly creates = input(true);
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
  /** La plaque qui glisse sous l'époque ouverte */
  protected readonly cursor = signal<{ left: number; width: number } | null>(
    null,
  );
  /** Où la liste glisse d'elle-même (px) : la frise y est déjà */
  protected gliding: number | null = null;
  private readonly feel = inject(UiFeel);
  private readonly page =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    // (on arrive sur l'époque de celui qui est choisi)
    afterNextRender(() => {
      const picked = this.picked();
      const at = this.groups().findIndex(({ tiles }) =>
        tiles.some(({ id }) => picked.includes(id)),
      );
      const start = Math.max(0, at < 0 ? 1 : at);
      const { list, tops } = this.places();
      list.scrollTop = tops[start]!;
      this.light(start, false);
      this.page
        .querySelector(".cast [aria-pressed=true]")
        ?.scrollIntoView?.({ block: "nearest" });
    });
    // (les lettres du jeu arrivent parfois après, et l'écran peut tourner)
    const measure = () => this.light(this.at(), false);
    void document.fonts?.ready.then(measure);
    window.addEventListener("resize", measure);
    inject(DestroyRef).onDestroy(() =>
      window.removeEventListener("resize", measure),
    );
  }

  protected jump(at: number) {
    const { list, tops } = this.places();
    const most = list.scrollHeight - list.clientHeight;
    const top = Math.min(tops[at]!, most);
    if (Math.abs(list.scrollTop - top) > 1) {
      this.gliding = top;
      list.scrollTo?.({ top, behavior: still() ? "instant" : "smooth" });
    }
    this.light(at, true);
  }

  protected follow() {
    const { list, tops } = this.places();
    if (this.gliding !== null) {
      if (Math.abs(list.scrollTop - this.gliding) <= 1) {
        this.gliding = null;
      }
      return;
    }
    // (un peu d'avance : le titre n'a pas besoin de toucher le haut)
    const passed = tops.filter((top) => top <= list.scrollTop + 40);
    const at = Math.max(0, passed.length - 1);
    if (at !== this.at()) {
      this.feel.buzz("era");
      this.light(at, true);
    }
  }

  /** Allume une époque ; la frise la garde en vue */
  private light(at: number, glide: boolean) {
    this.at.set(at);
    const nav = this.page.querySelector<HTMLElement>(".eras");
    const era = nav?.querySelectorAll<HTMLElement>("button")[at];
    if (nav && era) {
      const { offsetLeft: left, offsetWidth: width } = era;
      this.cursor.set({ left, width });
      nav.scrollTo?.({
        left: left + (width - nav.clientWidth) / 2,
        behavior: glide && !still() ? "smooth" : "instant",
      });
    }
  }

  private places() {
    const list = this.page.querySelector<HTMLElement>(".cast")!;
    const tops = [...list.children].map(
      (group) => (group as HTMLElement).offsetTop,
    );
    return { list, tops };
  }
}
