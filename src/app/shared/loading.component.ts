import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
} from "@angular/core";
import { BackdropComponent } from "./backdrop.component";
import { IconComponent } from "./icon.component";
import { LoaderService } from "./loader.service";
import { PadMenuDirective } from "./pad-menu.directive";
import { dayOf } from "./release-notes";

const at = (angle: number, r: number) =>
  `${(Math.sin(angle) * r).toFixed(1)} ${(-Math.cos(angle) * r).toFixed(1)}`;

/** Les douze heures du cadran, un peu écartées */
const HOURS = Array.from({ length: 12 }, (_, i) => {
  const [from, to] = [i + 0.05, i + 0.95].map((h) => (h * Math.PI) / 6);
  return `M${at(from!, 95)}A95 95 0 0 1 ${at(to!, 95)}`;
});

const TEXTS = {
  first: {
    title: "Premier chargement",
    about: "Le jeu se range dans votre appareil. C’est une seule fois.",
    foot: "Si vous jouez tout de suite, le reste arrive pendant ce temps.",
  },
  update: {
    title: "Mise à jour",
    about: "Seuls les fichiers qui ont changé sont téléchargés.",
    foot: "Si vous jouez tout de suite, elle servira au prochain lancement.",
  },
  cut: {
    title: "Chargement interrompu",
    about: "Le réseau ne répond plus. Ce qui est arrivé est gardé.",
    foot: "La suite reprendra au prochain lancement.",
  },
} as const;

/** Le chargement du départ : la jauge, ses étapes, et les nouveautés pour patienter */
@Component({
  selector: "app-loading",
  imports: [BackdropComponent, IconComponent, PadMenuDirective],
  template: `
    @if (texts(); as text) {
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="loading-title"
        appPadMenu
        (back)="loader.skip()"
      >
        <app-backdrop />
        <div class="dial">
          <svg
            viewBox="-100 -100 200 200"
            role="progressbar"
            aria-label="Chargement"
            aria-valuemin="0"
            aria-valuemax="100"
            [attr.aria-valuenow]="loader.percent()"
          >
            <circle r="86" />
            @for (hour of hours; track hour) {
              <path
                [attr.d]="hour"
                [class.on]="$index < reached()"
                [class.now]="$index === reached()"
              />
            }
            <text class="twelve" y="-68">XII</text>
            <text class="percent" y="6">{{ loader.percent() }} %</text>
            <text class="files" y="30">{{ files() }}</text>
          </svg>
          <p class="now">{{ (now() ?? pause()).name }}</p>
          <p class="about">{{ (now() ?? pause()).about }}</p>
        </div>
        <div class="side">
          <h1 id="loading-title">{{ text.title }}</h1>
          <p>{{ text.about }}</p>
          <ol>
            @for (row of rows(); track row.name) {
              <li [class.done]="row.done" [class.now]="row === now()">
                <i aria-hidden="true">{{
                  row.done ? "✓" : row === now() ? "▸" : "–"
                }}</i>{{ row.name }}
              </li>
            }
          </ol>
          <div class="card">
            <div class="news" tabindex="-1">
              @for (note of loader.notes(); track note.version) {
                <h2>
                  Version {{ note.version }} <small>{{ day(note) }}</small>
                </h2>
                <ul>
                  @for (line of note.notes; track line) {
                    <li>{{ line }}</li>
                  }
                </ul>
              }
            </div>
          </div>
          <footer>
            <p>{{ text.foot }}</p>
            <button class="button" type="button" (click)="loader.skip()">
              <app-icon name="play" />{{
                loader.phase() === "cut" ? "Jouer" : "Jouer sans attendre"
              }}
            </button>
          </footer>
        </div>
      </section>
    }
  `,
  styles: `
    section {
      position: fixed;
      inset: 0;
      z-index: 20;
      display: grid;
      grid-template: minmax(0, 1fr) / minmax(0, 0.56fr) minmax(0, 1fr);
      gap: 28px;
      align-items: center;
      padding: var(--safe-y) max(var(--safe-x), 24px);
      background: var(--ink);
    }
    .dial,
    .side {
      position: relative;
      max-width: 720px;
    }
    .dial {
      text-align: center;
    }
    svg {
      display: block;
      width: min(100%, calc(64 * var(--dvh)));
      margin: 0 auto 8px;
    }
    circle {
      fill: #04101ccc;
      stroke: var(--line);
      stroke-width: 1;
    }
    path {
      fill: none;
      stroke: #17455a;
      stroke-width: 8;
    }
    path.on {
      stroke: var(--accent);
    }
    path.now {
      stroke: #ff8a1a;
    }
    text {
      fill: var(--text);
      text-anchor: middle;
    }
    .twelve {
      font-size: 11px;
      font-weight: 700;
    }
    .percent {
      font-size: 40px;
      font-style: italic;
      font-weight: 700;
    }
    .files {
      fill: var(--dim);
      font-size: 11px;
      font-weight: 600;
    }
    p {
      color: var(--dim);
      font-size: 0.85rem;
      line-height: 1.25;
    }
    .dial .now {
      color: var(--accent);
      font-size: 1.2rem;
      font-style: italic;
      font-weight: 700;
    }
    .side {
      display: grid;
      gap: 8px;
      max-height: 100%;
      grid-template-rows: auto auto auto minmax(0, 1fr) auto;
    }
    h1 {
      font-size: 1.45rem;
      font-style: italic;
      line-height: 1.1;
    }
    ol,
    ul {
      margin: 0;
      padding: 0;
      list-style: none;
    }
    ol {
      display: grid;
      grid-template-columns: repeat(3, auto);
      justify-content: space-between;
      gap: 2px 12px;
      font-size: 0.82rem;
      font-weight: 600;
      white-space: nowrap;
    }
    ol li {
      color: #7fa9bd;
    }
    ol .done {
      color: var(--dim);
    }
    ol .now {
      color: var(--text);
    }
    i {
      display: inline-block;
      width: 1.3em;
      color: #3b7089;
      font-style: normal;
    }
    .done i {
      color: var(--accent);
    }
    .now i {
      color: #ff8a1a;
    }
    .card {
      min-height: 0;
      max-height: calc(40 * var(--dvh));
      padding: 10px 4px 10px 16px;
      display: grid;
    }
    .news {
      min-height: 0;
      padding-right: 12px;
      overflow-y: auto;
      touch-action: pan-y;
    }
    h2 {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      color: var(--accent);
      font-size: 1rem;
      font-style: italic;
    }
    h2 small {
      color: var(--dim);
      font-size: 0.75rem;
      font-style: normal;
      font-weight: 600;
    }
    ul + h2 {
      margin-top: 10px;
    }
    ul li {
      padding-left: 1em;
      font-size: 0.82rem;
      line-height: 1.4;
      text-indent: -1em;
    }
    ul li::before {
      content: "•";
      display: inline-block;
      width: 1em;
      text-indent: 0;
    }
    footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }
    footer p {
      font-size: 0.75rem;
    }
    .button {
      --edge: var(--accent);
      flex: none;
    }
    @media (min-height: 560px) {
      section {
        gap: 48px;
        padding-inline: 6vw;
        font-size: 1.15rem;
      }
      .side {
        gap: 16px;
      }
      h1 {
        font-size: 2.2rem;
      }
      p,
      ol,
      ul li {
        font-size: 1.05rem;
      }
      .dial .now {
        font-size: 1.7rem;
      }
      footer p {
        font-size: 0.95rem;
      }
    }
    /* (debout : l'un sous l'autre) */
    @media (max-width: 620px) {
      section {
        grid-template: auto minmax(0, 1fr) / 1fr;
      }
      svg {
        width: calc(34 * var(--dvh));
      }
      ol {
        grid-template-columns: repeat(2, auto);
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoadingComponent {
  protected readonly loader = inject(LoaderService);
  protected readonly hours = HOURS;
  protected readonly day = dayOf;
  protected readonly texts = computed(() => {
    const phase = this.loader.phase();
    return phase === "none" ? null : TEXTS[phase];
  });
  protected readonly rows = computed(() =>
    this.loader.steps().map(({ name, about, urls }, i) => ({
      ...{ name, about },
      done: this.loader.done()[i] === urls.length,
    })),
  );
  /** L'étape en cours : la première qui n'a pas tout */
  protected readonly now = computed(() =>
    this.rows().find(({ done }) => !done),
  );
  /** Avant la première étape, et après la dernière */
  protected readonly pause = computed(() =>
    this.rows().length
      ? { name: "Presque prêt", about: "Le jeu range ce qui est arrivé" }
      : { name: "Préparation", about: "Liste des fichiers" },
  );
  protected readonly reached = computed(() =>
    Math.floor((this.loader.percent() * 12) / 100),
  );
  protected readonly files = computed(() => {
    const all = this.loader.steps().reduce((n, { urls }) => n + urls.length, 0);
    const here = this.loader.done().reduce((n, count) => n + count, 0);
    const say = (n: number) => n.toLocaleString("fr-FR");
    return all
      ? `${say(here)} fichier${here > 1 ? "s" : ""} sur ${say(all)}`
      : "";
  });
}
