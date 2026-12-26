import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  signal,
} from "@angular/core";
import type { Craft } from "../game/craft";
import type { FrameStats } from "../game/frame-stats";

const ms = (value: number | undefined): string =>
  value === undefined
    ? "?"
    : value < 1000
      ? `${Math.round(value)} ms`
      : `${(value / 1000).toLocaleString("fr-FR", { maximumFractionDigits: 2 })} s`;
const count = (value: number | undefined): string =>
  Math.round(value ?? 0).toLocaleString("fr-FR");

/** Les mesures d'une carte faite de modules, et les interrupteurs de ses lampes */
@Component({
  selector: "app-craft-panel",
  template: `
    <button type="button" [attr.aria-expanded]="open()" (click)="toggle()">
      {{ open() ? "Fermer" : "Mesures" }}
    </button>
    @if (open()) {
      <section>
        <h2>{{ craft().plan.name }}</h2>
        <dl>
          @for (line of lines(); track line[0]) {
            <dt>{{ line[0] }}</dt>
            <dd>{{ line[1] }}</dd>
          }
        </dl>
        <div role="group" aria-label="Circuits de lampes">
          @for (on of power(); track $index) {
            <button
              type="button"
              [attr.aria-pressed]="on === 1"
              (click)="flip($index)"
            >
              Lampes {{ $index + 1 }}
            </button>
          }
        </div>
      </section>
    }
  `,
  styleUrl: "./craft-panel.component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CraftPanelComponent {
  readonly craft = input.required<Craft>();
  readonly stats = input<FrameStats | null>(null);
  protected readonly open = signal(true);
  protected readonly power = signal<readonly number[]>([1, 1, 1, 1]);

  protected readonly lines = computed(() => {
    const { report } = this.craft();
    const stats = this.stats();
    return [
      ["Lecture du plan", ms(report.blocks)],
      ["Kit reçu, puis lu", `${ms(report.fetch)}, ${ms(report.read)}`],
      ["Assemblage", ms(report.weld)],
      [`Lumière, ${report.workers ?? "?"} ouvriers`, ms(report.light)],
      ["Points et lampes", `${count(report.points)}, ${report.lamps ?? "?"}`],
      ["Chemins des bots", ms(report.paths)],
      ["Vers la carte graphique", ms(report.upload)],
      ["Première image", ms(report.first)],
      ["Total", ms(report.total)],
      ["Images par seconde", `${stats?.fps ?? "?"}`],
      ["Appels de dessin", count(stats?.drawCalls)],
      ["Triangles à l'écran", count(stats?.triangles)],
      ["Triangles de la carte", count(report.triangles)],
    ] as const;
  });

  protected toggle() {
    this.open.update((open) => !open);
  }

  /** Allume ou éteint un circuit ; la carte s'adapte à la prochaine image */
  protected flip(circuit: number) {
    const { power } = this.craft();
    power[circuit] = power[circuit] === 1 ? 0 : 1;
    this.power.set([...power]);
  }
}
