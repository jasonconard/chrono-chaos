import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  signal,
  viewChild,
} from "@angular/core";
import { IconComponent } from "../../shared/icon.component";

/** De quoi ne pas perdre de vue, en avançant, le dernier choix qu'on voyait (pixels) */
const OVERLAP = 60;

/** Des choix côte à côte, trop nombreux pour la place : la ligne défile */
@Component({
  selector: "app-reel",
  imports: [IconComponent],
  template: `
    <div class="options" #row (scroll)="look()"><ng-content /></div>
    <button
      class="cut"
      type="button"
      [attr.aria-label]="ended() ? 'Revenir au début' : 'Voir la suite'"
      (click)="slide()"
    >
      <app-icon name="next" [class.back]="ended()" />
    </button>
  `,
  styles: `
    :host {
      display: flex;
      gap: 4px;
      min-width: 0;
    }
    .options {
      // (offsetLeft, plus bas, part de la rangée)
      position: relative;
      flex: 1;
      min-width: 0;
      overflow-x: auto;
      scrollbar-width: none;
    }
    button {
      --corner: 10px;
      display: grid;
      flex: none;
      place-items: center;
      width: 48px;
      height: 48px;
      padding: 0;
    }
    app-icon {
      color: var(--accent);
    }
    .back {
      rotate: 180deg;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReelComponent {
  private readonly row = viewChild.required<ElementRef<HTMLElement>>("row");
  /** On est au bout : le bouton ramène au début */
  protected readonly ended = signal(false);

  constructor() {
    // Le choix déjà fait se voit d'entrée
    afterNextRender(() => {
      const row = this.row().nativeElement;
      const chosen = row.querySelector<HTMLElement>("[aria-pressed=true]");
      if (chosen) {
        const middle = chosen.offsetLeft + chosen.offsetWidth / 2;
        row.scrollLeft = middle - row.clientWidth / 2;
      }
      this.look();
    });
  }

  protected look() {
    const { scrollLeft, clientWidth, scrollWidth } = this.row().nativeElement;
    this.ended.set(
      scrollLeft > 0 && scrollLeft + clientWidth > scrollWidth - 4,
    );
  }

  protected slide() {
    const row = this.row().nativeElement;
    row.scrollTo({
      left: this.ended() ? 0 : row.scrollLeft + row.clientWidth - OVERLAP,
      behavior: "smooth",
    });
  }
}
