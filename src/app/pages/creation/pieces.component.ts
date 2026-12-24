import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  computed,
  inject,
  input,
  output,
  signal,
} from "@angular/core";
import { type Catalog, partsOf, piecesFor } from "../../render/look/catalog";
import { locks } from "../../game/ligue";
import { IconComponent } from "../../shared/icon.component";
import { type BodyId, type Slot, isOptional } from "../../sim/look";

/** Les pièces d'une famille, avec leur image */
@Component({
  selector: "app-pieces",
  imports: [IconComponent],
  template: `
    @if (hint()) {
      <p>{{ hint() }}</p>
    }
    @if (optional()) {
      <button
        class="cut"
        type="button"
        [attr.aria-pressed]="!worn()"
        (click)="picked.emit(null)"
      >
        <b aria-hidden="true">–</b>
        <span>{{ slot() === "chapeau" ? "Aucun" : "Aucune" }}</span>
      </button>
    }
    @for (piece of pieces(); track piece.image) {
      <button
        class="cut"
        type="button"
        [attr.aria-pressed]="worn() === piece.id"
        [class.sealed]="piece.trial"
        [attr.aria-disabled]="piece.trial ? true : null"
        (click)="piece.trial || picked.emit(piece.id)"
      >
        @if (piece.trial) {
          <app-icon name="lock" />
        }
        @if (!missing().includes(piece.image)) {
          <img
            [src]="piece.image"
            alt=""
            loading="lazy"
            decoding="async"
            width="160"
            height="160"
            (error)="missing.set([...missing(), piece.image])"
          />
        }
        <span>{{ piece.name }}</span>
        @if (piece.trial; as trial) {
          <small>Argent dans «&nbsp;{{ trial.name }}&nbsp;»</small>
        }
      </button>
    }
  `,
  styles: `
    :host {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(80px, 1fr));
      grid-auto-rows: max-content;
      gap: 8px;
      // (la lueur du choix dépasse un peu de sa carte)
      margin: -6px;
      padding: 6px;
      overflow-y: auto;
      overscroll-behavior: contain;
    }
    p {
      grid-column: 1 / -1;
      color: var(--accent);
      font-size: 0.9rem;
      font-weight: 600;
    }
    button {
      --corner: 10px;
      --fill: #071a2a;
      --edge: #23627c;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 2px;
      min-width: 0;
      min-height: 104px;
      padding: 5px;
      font-size: 0.82rem;
      font-weight: 600;
      line-height: 1.15;

      &[aria-pressed="true"] {
        --fill: #0b5f80;
        --edge: var(--accent);
        --thick: 2.5px;
        color: inherit;
      }
    }
    .sealed {
      --fill: #06121d;
      --edge: #1d4a5e;
      color: var(--dim);

      img {
        filter: grayscale(1) brightness(0.45);
      }
      app-icon {
        position: absolute;
        top: 6px;
        right: 6px;
        color: var(--accent);
      }
    }
    small {
      color: var(--accent);
      font-size: 0.72rem;
      font-weight: 600;
      line-height: 1.1;
    }
    img,
    b {
      width: auto;
      height: 74px;
    }
    b {
      display: grid;
      place-content: center;
      color: var(--dim);
      font-size: 2.4rem;
    }
    @media (max-width: 800px) {
      :host {
        grid-template-columns: repeat(auto-fill, minmax(72px, 1fr));
      }
    }
    @media (min-height: 560px) {
      :host {
        grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
      }
      button {
        min-height: 170px;
        padding: 10px;
        font-size: 1rem;
      }
      img,
      b {
        height: 124px;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PiecesComponent {
  readonly body = input.required<BodyId>();
  readonly slot = input.required<Slot>();
  readonly catalog = input.required<Catalog>();
  /** La pièce portée ; rien : pas de chapeau, de barbe ou de tenue */
  readonly worn = input<string>();
  /** Une remarque au-dessus des pièces */
  readonly hint = input("");
  /** Celle que ce personnage portait à l'ouverture : elle ne se verrouille pas */
  readonly kept = input<string>();
  readonly picked = output<string | null>();
  private readonly locked = locks();
  /** Les images qui n'existent pas : le nom suffit */
  protected readonly missing = signal<readonly string[]>([]);
  protected readonly optional = computed(() => isOptional(this.slot()));
  protected readonly pieces = computed(() =>
    piecesFor(this.catalog(), this.slot()).map((id) => ({
      ...{ id, name: this.catalog().pieces[id]!.nom },
      // (celle qu'un personnage porte déjà reste à lui)
      trial: id === this.kept() ? undefined : this.locked.get(id),
      image: `${partsOf(this.body())}/${id}.vignette.webp`,
    })),
  );

  constructor() {
    const list = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    let shown: unknown;
    // À l'ouverture d'une famille, la pièce portée est au milieu. Ensuite la liste ne
    // bouge que si le hasard en choisit une hors de vue.
    afterRenderEffect(() => {
      const [pieces, worn] = [this.pieces(), this.worn()];
      const opened = shown !== pieces;
      shown = pieces;
      const at = worn ? pieces.findIndex(({ id }) => id === worn) : -1;
      const cards = list.querySelectorAll("button");
      const item = cards[at + (this.optional() ? 1 : 0)];
      if (!item) {
        return;
      }
      const [box, one] = [list, item].map((e) => e.getBoundingClientRect());
      const hidden = one!.bottom <= box!.top || one!.top >= box!.bottom;
      if (opened || hidden) {
        const middle = (box!.top + box!.bottom) / 2;
        list.scrollTop += (one!.top + one!.bottom) / 2 - middle;
      }
    });
  }
}
