import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterNextRender,
  inject,
  output,
  viewChild,
} from "@angular/core";
import { LONGEST_MAP_NAME } from "../../craft/read";
import { EditorState } from "./editor-state";

/** Le nom de la carte, et le retour à sa version d'ouverture */
@Component({
  selector: "app-map-name",
  template: `
    <section
      class="card"
      role="dialog"
      aria-modal="true"
      aria-labelledby="map-name"
    >
      <h2 id="map-name">Nom de la carte</h2>
      <input
        #field
        type="text"
        aria-labelledby="map-name"
        autocomplete="off"
        spellcheck="false"
        enterkeyhint="done"
        [maxLength]="longest"
        [value]="state.plan().name"
        (keydown.enter)="done()"
      />
      <div>
        <button class="button" type="button" (click)="restore()">
          Revenir à la version d’ouverture
        </button>
        <button class="button yes" type="button" (click)="done()">
          Terminé
        </button>
      </div>
    </section>
  `,
  styles: `
    // (en haut : le clavier du téléphone prend le bas)
    :host {
      position: fixed;
      inset: 0;
      z-index: 10;
      display: grid;
      place-content: start center;
      padding: var(--safe-y) var(--safe-x);
      background: #030812d9;
    }
    section {
      --edge: var(--accent);
      --thick: 2px;
      width: min(560px, 100%);
    }
    input {
      height: 52px;
      padding: 0 14px;
      border: 1.5px solid var(--line);
      border-radius: 0;
      color: var(--text);
      background: #030812;
      font: inherit;
      font-size: 1.2rem;
      font-weight: 700;

      &:focus-visible {
        border-color: #fff;
        outline: 2px solid #fff;
      }
    }
    div {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 12px;
    }
    .yes {
      --edge: #d5f8ff;
      --fill: var(--accent);
      color: var(--ink);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MapNameComponent {
  protected readonly state = inject(EditorState);
  protected readonly longest = LONGEST_MAP_NAME;
  readonly closed = output<void>();
  private readonly field =
    viewChild.required<ElementRef<HTMLInputElement>>("field");

  constructor() {
    afterNextRender(() => this.field().nativeElement.select());
  }

  /** (un nom vide laisse l'ancien) */
  done() {
    this.state.rename(this.field().nativeElement.value);
    this.closed.emit();
  }

  protected restore() {
    this.state.restore();
    this.closed.emit();
  }
}
