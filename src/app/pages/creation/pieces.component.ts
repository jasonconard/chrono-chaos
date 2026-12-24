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
import { type BodyId, type Slot, isOptional } from "../../sim/look";

/** Les pièces d'une famille, avec leur image */
@Component({
  selector: "app-pieces",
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
        (click)="picked.emit(piece.id)"
      >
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
  readonly picked = output<string | null>();
  /** Les images qui n'existent pas : le nom suffit */
  protected readonly missing = signal<readonly string[]>([]);
  protected readonly optional = computed(() => isOptional(this.slot()));
  protected readonly pieces = computed(() =>
    piecesFor(this.catalog(), this.slot()).map((id) => ({
      ...{ id, name: this.catalog().pieces[id]!.nom },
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
