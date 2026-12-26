import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  output,
  signal,
} from "@angular/core";
import { LOTS, type Lot } from "../../craft/lots";
import { OBJECTS, type ObjectSpec } from "../../craft/objects";
import { DecorState, type Shelf } from "./decor-state";
import { EditorState } from "./editor-state";
import { EraPickerComponent } from "./era-picker.component";
import { EraState } from "./era-state";

const SHELVES: readonly { readonly id: Shelf; readonly name: string }[] = [
  { id: "lots", name: "Lots" },
  { id: "furniture", name: "Meubles" },
  { id: "fragile", name: "À casser" },
  { id: "walls", name: "Aux murs" },
  { id: "lights", name: "Lumières" },
  { id: "outside", name: "Dehors" },
  { id: "extras", name: "Figurants" },
];

/** Les objets à poser, rangés par familles ; un lot en pose plusieurs d'un coup */
@Component({
  selector: "app-decor-band",
  imports: [EraPickerComponent],
  template: `
    <div class="shelves" role="group" aria-label="Familles">
      @for (one of shelves(); track one.id) {
        <button
          class="slant"
          type="button"
          [attr.aria-pressed]="decor.shelf() === one.id"
          (click)="decor.shelf.set(one.id)"
        >
          {{ one.name }}
        </button>
      }
    </div>
    <div class="goods">
      <app-era-picker [(era)]="shop.era" [(open)]="choosing" />
      @for (one of goods(); track one.id) {
        <button
          class="cut"
          type="button"
          [disabled]="state.full() && !decor.swapping()"
          (click)="taken.emit(one)"
        >
          <img
            [src]="'assets/editor/' + folder() + '/' + one.id + '.webp'"
            alt=""
            width="128"
            height="128"
            loading="lazy"
            decoding="async"
          />
          <span>{{ one.name }}</span>
        </button>
      }
    </div>
  `,
  styles: `
    :host {
      display: grid;
      gap: 7px;
    }
    .shelves {
      display: flex;
      gap: 0;
    }
    .slant {
      flex: 0 1 108px;
      min-height: 40px;
      padding: 0 4px;
      font-size: 0.85rem;
    }
    .goods {
      display: flex;
      gap: 6px;
      overflow-x: auto;
      scrollbar-width: none;
    }
    .cut {
      --corner: 9px;
      display: flex;
      flex: 0 0 94px;
      flex-direction: column;
      align-items: center;
      justify-content: space-between;
      height: 74px;
      padding: 3px 3px 6px;
      font-size: 0.76rem;
      font-weight: 700;
      line-height: 1;
      white-space: nowrap;
    }
    img {
      width: auto;
      height: 48px;
    }
    @media (min-width: 1100px) and (min-height: 560px) {
      .shelves {
        flex-wrap: wrap;
      }
      .slant {
        flex: 1 0 84px;
      }
      .goods {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        overflow: visible;
      }
      .cut {
        height: 98px;
        white-space: normal;
        text-align: center;
        text-wrap: balance;
      }
      img {
        height: 60px;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DecorBandComponent {
  protected readonly state = inject(EditorState);
  protected readonly decor = inject(DecorState);
  protected readonly shop = inject(EraState);
  protected readonly choosing = signal(false);
  readonly taken = output<ObjectSpec | Lot>();

  /** (un objet ne se remplace pas par un lot) */
  protected readonly shelves = computed(() =>
    this.decor.swapping() ? SHELVES.slice(1) : SHELVES,
  );
  protected readonly goods = computed((): readonly (ObjectSpec | Lot)[] => {
    const [shelf, { mine }] = [this.decor.shelf(), this.shop];
    return this.choosing()
      ? []
      : shelf === "lots"
        ? LOTS.filter(mine)
        : OBJECTS.filter((one) => one.family === shelf && mine(one));
  });
  protected readonly folder = computed(() =>
    this.decor.shelf() === "lots" ? "lots" : "objets",
  );
}
