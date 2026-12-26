import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  output,
} from "@angular/core";
import type { Report } from "../../craft/check";
import { MODE_NAMES } from "../../game/match-rules";
import { IconComponent } from "../../shared/icon.component";
import { CheckState } from "./check-state";
import { faultName } from "./labels";

type Row = Report["faults"][number];

/** Ce qui manque à la carte, et les modes qu'on peut déjà y jouer */
@Component({
  selector: "app-check-panel",
  imports: [IconComponent],
  template: `
    <h2>{{ title() }}</h2>
    <button
      class="button close"
      type="button"
      aria-label="Fermer"
      (click)="closed.emit()"
    >
      <app-icon name="close" />
    </button>
    @if (rows().length > 0) {
      <ul>
        @for (row of rows(); track $index) {
          <li>
            <button
              class="cut where"
              type="button"
              (click)="shown.emit(row.fault)"
            >
              <b>{{ row.title }}</b>
              <small>{{ row.about }}</small>
            </button>
            @if (row.fixable) {
              <button
                class="button yes"
                type="button"
                [attr.aria-label]="'Réparer : ' + row.title"
                [disabled]="check.busy()"
                (click)="check.repair(row.fault)"
              >
                Réparer
              </button>
            }
          </li>
        }
      </ul>
      @if (fixable() > 1) {
        <button
          class="button all"
          type="button"
          [disabled]="check.busy()"
          (click)="check.repair(null)"
        >
          {{ check.busy() ? "Réparation…" : "Tout réparer" }}
        </button>
      }
    }
    @if (modes(); as list) {
      <p><b>Déjà jouable</b>{{ list }}</p>
    }
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    h2 {
      min-height: 44px;
      margin: 0;
      padding-right: 52px;
      font-size: 1.15rem;
      line-height: 44px;
    }
    .close {
      position: absolute;
      top: 8px;
      right: 8px;
      width: 48px;
      padding: 0;
    }
    ul {
      display: grid;
      gap: 6px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    li {
      display: flex;
      gap: 6px;
    }
    .where {
      --corner: 9px;
      display: flex;
      flex: 1;
      flex-direction: column;
      justify-content: center;
      min-width: 0;
      min-height: 52px;
      padding: 5px 10px;
      text-align: left;
      font-size: 0.98rem;
      line-height: 1.2;
    }
    small,
    p {
      font-size: 0.82rem;
      font-weight: 600;
      color: var(--dim);
    }
    .yes {
      --edge: #d5f8ff;
      --fill: var(--accent);
      flex: none;
      padding: 0 12px;
      color: var(--ink);
      font-size: 0.92rem;
    }
    p {
      margin: 4px 0 0;
      color: #5dff9b;
      font-size: 0.9rem;
      line-height: 1.3;

      b {
        display: block;
        font-size: 0.82rem;
        color: var(--dim);
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckPanelComponent {
  protected readonly check = inject(CheckState);
  readonly closed = output<void>();
  /** Emmène sur place */
  readonly shown = output<Row>();

  protected readonly rows = computed(() =>
    (this.check.report()?.faults ?? []).map((fault) => ({
      ...{ fault, ...faultName(fault) },
      // (une porte au bord du vide peut être voulue, et un fil se tire à la main)
      fixable: fault.kind !== "ledge" && fault.kind !== "idle",
    })),
  );
  protected readonly fixable = computed(
    () => this.rows().filter(({ fixable }) => fixable).length,
  );
  protected readonly title = computed(() => {
    const rows = this.rows();
    if (!this.check.report()) {
      return "Lecture de la carte…";
    }
    if (rows.length === 0) {
      return "Tout est prêt";
    }
    const what = rows.length === 1 ? "une chose" : `${rows.length} choses`;
    // (une salle isolée ne manque pas : elle est à revoir)
    return rows.every(({ fault }) => "want" in fault)
      ? `Il manque ${what}`
      : `Encore ${what} à revoir`;
  });
  protected readonly modes = computed(() =>
    (this.check.report()?.modes ?? [])
      .map((mode) => MODE_NAMES[mode])
      .join(", "),
  );
}
