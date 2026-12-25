import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import type { MapId } from "../sim/maps";

const turn = (angle: number, from: number, to: number) => {
  const [x, y] = [Math.sin(angle), -Math.cos(angle)];
  return `M${(x * from).toFixed(1)} ${(y * from).toFixed(1)}L${(x * to).toFixed(1)} ${(y * to).toFixed(1)}`;
};

/** Soixante minutes, les heures plus longues, et la place du XII en haut */
const MINUTES = Array.from({ length: 59 }, (_, i) =>
  turn(((i + 1) * Math.PI) / 30, (i + 1) % 5 ? 91 : 86, 95),
).join("");

/** Éclats autour du cadran : place, taille, et couleur du logo */
const PIXELS = [
  ...[
    [-128, -62, 15, 4, 0],
    [-114, -48, 24, 5, 1],
    [-138, -30, 8, 4, 0],
    [-122, -18, 19, 6, 0],
  ],
  ...[
    [-134, 8, 21, 4, 1],
    [-119, 24, 10, 5, 0],
    [-142, 40, 13, 4, 0],
    [-108, -76, 8, 6, 0],
  ],
  ...[
    [104, -58, 22, 5, 0],
    [118, -42, 13, 4, 1],
    [109, -22, 27, 6, 0],
    [126, -8, 9, 4, 0],
  ],
  ...[
    [112, 14, 20, 4, 1],
    [104, 34, 11, 6, 0],
    [128, 48, 16, 4, 0],
    [98, -78, 12, 4, 0],
  ],
] as const;

/**
 * Tranches de l'image pendant un changement d'époque : place et hauteur (part du
 * cadran), décalage, et teinte
 */
const TEARS = [
  { y: 0.12, h: 0.05, shift: 0.05, tint: "" },
  { y: 0.24, h: 0.07, shift: -0.06, tint: "" },
  { y: 0.37, h: 0.05, shift: 0.07, tint: "#8a4dff66" },
  { y: 0.49, h: 0.1, shift: -0.04, tint: "" },
  { y: 0.63, h: 0.05, shift: 0.07, tint: "#35e0ff40" },
  { y: 0.77, h: 0.07, shift: -0.05, tint: "#8a4dff66" },
  { y: 0.88, h: 0.04, shift: 0.06, tint: "" },
].map(({ y, h, shift, tint }) => {
  // (aussi large que le cadran à cette hauteur)
  const half = Math.sqrt(0.25 - (y + h / 2 - 0.5) ** 2);
  return { y, h, shift, tint, x: 0.5 - half, w: half * 2 };
});

/** La durée du passage d'une époque à l'autre */
export const SHIFT_MS = 900;

/**
 * Une horloge ouverte sur une époque : la carte choisie, ou un mystère. `photo` montre
 * l'image d'une carte créée ; sans image, le contenu donné remplace le « ? ».
 */
@Component({
  selector: "app-portal",
  template: `
    <div class="hole">
      @if (map(); as id) {
        <img [src]="'assets/menu/maps/' + id + '.webp'" alt="" />
      } @else if (photo()) {
        <img [src]="photo()" alt="" />
      } @else {
        <b><ng-content>?</ng-content></b>
      }
      @if (to(); as next) {
        <img class="next" [src]="'assets/menu/maps/' + next + '.webp'" alt="" />
      }
    </div>
    @if (to(); as next) {
      <div class="tear">
        @for (id of [next, map()]; track $index) {
          <div [class.after]="$index">
            @for (t of tears; track t.y) {
              <i
                [style]="{
                  '--x': t.x,
                  '--y': t.y,
                  '--w': t.w,
                  '--h': t.h,
                  '--shift': t.shift,
                }"
                [style.background-image]="
                  'linear-gradient(' +
                  (t.tint || '#0000') +
                  ' 0 0), url(assets/menu/maps/' +
                  id +
                  '.webp)'
                "
              ></i>
            }
          </div>
        }
      </div>
    }
    <svg viewBox="-110 -110 220 220">
      @if (awake()) {
        <g class="slow">
          <path d="M43.7-94.8A104.4 104.4 0 0 1 98.7-34" />
          <path class="violet" d="M-101 26A104.4 104.4 0 0 1-92-49" />
        </g>
        <g class="back">
          <path class="faint" d="M-85 60A104.4 104.4 0 0 0 18 102.8" />
          <path class="fire" d="M88 56A104.4 104.4 0 0 0 103 17" />
        </g>
      }
      <path class="minutes" [attr.d]="minutes" />
      <text y="-83">XII</text>
      @if (awake()) {
        <path class="hand" d="M0-97V-80" />
        @for (p of pixels; track $index) {
          <rect
            [attr.x]="p[0]"
            [attr.y]="p[1]"
            [attr.width]="p[2]"
            [attr.height]="p[3]"
            [class.violet]="p[4]"
            [style.animation-delay.s]="(($index * 7) % 11) * -0.37"
          />
        }
      }
      @if (to()) {
        <g class="spin"><path d="M0 14V-72" /></g>
        <g class="spin short"><path d="M0 10V-50" /></g>
      }
    </svg>
  `,
  styles: `
    :host {
      position: relative;
      display: block;
      aspect-ratio: 1;
      container-type: inline-size;
    }
    .hole {
      position: absolute;
      inset: 6%;
      display: grid;
      place-items: center;
      border: max(2px, 0.9cqw) solid var(--line);
      border-radius: 50%;
      background: conic-gradient(#1290b8, #5b3df5, #04101c, #35e0ff, #1290b8);
      overflow: hidden;
    }
    :host(.awake) .hole {
      border-color: var(--accent);
      box-shadow: 0 0 7cqw #35e0ff99;
    }
    .hole::after {
      content: "";
      position: absolute;
      inset: 0;
      background: radial-gradient(#0000 52%, #030812 70%);
    }
    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    b {
      font-size: 40cqw;
      line-height: 1;
    }
    /* D'une époque à l'autre, en 0,9 s : les aiguilles s'emballent, puis le parasite */
    .next {
      position: absolute;
      animation: appear 0.7s steps(1) both;
    }
    .tear {
      --size: 88cqw;
      position: absolute;
      inset: 6%;
    }
    .tear div {
      position: absolute;
      inset: 0;
      opacity: 0;
      animation: tear 0.2s 0.5s steps(1);
    }
    .tear .after {
      animation-delay: 0.7s;
    }
    i {
      position: absolute;
      top: calc(var(--y) * 100%);
      left: calc((var(--x) + var(--shift)) * 100%);
      width: calc(var(--w) * 100%);
      height: calc(var(--h) * 100%);
      background: 50% calc(var(--y) * var(--size) * -1) / auto var(--size);
    }
    .spin {
      animation: spin 0.9s cubic-bezier(0.6, 0, 0.9, 0.7) both;
    }
    .short {
      animation-name: spin-short;
    }
    :host(.awake) .spin path {
      stroke: var(--text);
      stroke-width: 4;
    }
    svg {
      position: absolute;
      inset: 0;
      overflow: visible;
    }
    path {
      fill: none;
      stroke: var(--line);
    }
    :host(.awake) path {
      stroke: var(--accent);
    }
    .minutes {
      stroke-width: 1.4;
    }
    text {
      fill: var(--text);
      font-size: 13px;
      font-weight: 700;
      text-anchor: middle;
      dominant-baseline: middle;
    }
    g path {
      stroke-width: 3;
    }
    .faint {
      opacity: 0.5;
    }
    :host(.awake) .violet {
      stroke: var(--violet);
    }
    :host(.awake) .fire {
      stroke: #ff8a1a;
    }
    .slow {
      animation: turn 40s linear infinite;
    }
    .back {
      animation: turn 26s linear infinite reverse;
    }
    .hand {
      stroke-width: 3;
      animation: turn 60s steps(60) infinite;
    }
    rect {
      fill: var(--accent);
      animation: jump 4.07s steps(1) infinite;
    }
    rect.violet {
      fill: var(--violet);
    }
    @keyframes appear {
      from {
        opacity: 0;
      }
    }
    @keyframes tear {
      from {
        opacity: 1;
      }
      35% {
        opacity: 1;
        transform: translateX(-4%);
      }
      70% {
        opacity: 1;
        transform: translateX(3%) scaleY(-1);
      }
    }
    @keyframes spin {
      to {
        transform: rotate(4turn);
      }
    }
    @keyframes spin-short {
      from {
        transform: rotate(0.3turn);
      }
      to {
        transform: rotate(2turn);
      }
    }
    @keyframes turn {
      to {
        transform: rotate(1turn);
      }
    }
    @keyframes jump {
      0% {
        opacity: 0.85;
      }
      38% {
        opacity: 0;
      }
      44% {
        opacity: 0.6;
        transform: translateX(7px);
      }
      50% {
        opacity: 0;
      }
      62% {
        opacity: 0.85;
        transform: translateX(-5px);
      }
      68% {
        opacity: 0.85;
        transform: none;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      g,
      .hand,
      rect {
        animation: none;
      }
    }
  `,
  host: { "aria-hidden": "true", "[class.awake]": "awake()" },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PortalComponent {
  /** Nulle : au hasard */
  readonly map = input.required<MapId | null>();
  /** L'image d'une carte créée, quand `map` est nulle */
  readonly photo = input("");
  /** Éclairé et en mouvement */
  readonly awake = input(true);
  /** L'époque qui vient : l'horloge y passe en `SHIFT_MS`, puis attend sa carte */
  readonly to = input<MapId | null>(null);
  protected readonly tears = TEARS;
  protected readonly minutes = MINUTES;
  protected readonly pixels = PIXELS;
}
