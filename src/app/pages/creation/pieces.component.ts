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
import type { BodyId, Slot } from "../../sim/look";

/** Les pièces d'une famille, avec leur image */
@Component({
  selector: "app-pieces",
  template: `
    @if (slot() === "chapeau") {
      <button
        class="cut"
        type="button"
        [attr.aria-pressed]="!worn()"
        (click)="picked.emit(null)"
      >
        <b aria-hidden="true">–</b>
        <span>Aucun</span>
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
      grid-template-columns: repeat(auto-fill, minmax(92px, 1fr));
      grid-auto-rows: max-content;
      gap: 8px;
      // (la lueur du choix dépasse un peu de sa carte)
      margin: -6px;
      padding: 6px;
      overflow-y: auto;
      overscroll-behavior: contain;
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
  /** La pièce portée ; rien : pas de chapeau */
  readonly worn = input<string>();
  readonly picked = output<string | null>();
  /** Les images qui n'existent pas : le nom suffit */
  protected readonly missing = signal<readonly string[]>([]);
  protected readonly pieces = computed(() =>
    piecesFor(this.catalog(), this.slot()).map((id) => ({
      ...{ id, name: this.catalog().pieces[id]!.nom },
      image: `${partsOf(this.body())}/${id}.vignette.webp`,
    })),
  );

  constructor() {
    const list = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    // (la pièce portée peut être tout en bas de sa famille)
    afterRenderEffect(() => {
      this.pieces();
      list
        .querySelector("[aria-pressed=true]")
        ?.scrollIntoView?.({ block: "nearest" });
    });
  }
}
