import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import type { GameMode } from "../../sim/world";

const at = (part: number, r: number) => {
  const turn = part * 2 * Math.PI;
  return `${(Math.sin(turn) * r).toFixed(1)} ${(-Math.cos(turn) * r).toFixed(1)}`;
};
/** Un morceau de cadran, en parts de tour depuis midi */
const arc = (from: number, to: number) =>
  `M${at(from, 41)}A41 41 0 ${to - from > 0.5 ? 1 : 0} 1 ${at(to, 41)}`;
const parts = (count: number, gap = 0.02) =>
  Array.from({ length: count }, (_, i) =>
    arc(i / count + gap, (i + 1) / count - gap),
  );

/** Allumé, éteint, ou couleur de feu */
type Tone = "" | "off" | "fire" | "gold" | "ill";

const DIALS: Readonly<
  Record<GameMode, readonly (readonly [path: string, tone: Tone])[]>
> = {
  // Huit combattants, chacun sa part
  solo: parts(8).map((path, i) => [path, i === 7 ? "" : "off"] as const),
  teams: [
    [arc(0.51, 0.99), ""],
    [arc(0.01, 0.49), "fire"],
  ],
  survival: parts(5).map((path, i) => [path, i < 3 ? "" : "off"] as const),
  countdown: [
    [arc(0.36, 0.995), "off"],
    [arc(0, 0.36), "fire"],
  ],
  // Le temps passé avec, sur ce qu'il faut tenir
  hourglass: [
    [arc(0.67, 0.99), "off"],
    [arc(0.01, 0.65), "gold"],
  ],
  // Une à nous, une à eux, une libre
  zones: parts(3).map(
    (path, i) => [path, (["", "fire", "off"] as const)[i]!] as const,
  ),
  // Un contaminé, et ça gagne ses voisins
  virus: parts(8).map((path, i) => [path, i < 3 ? "ill" : "off"] as const),
  // Chacun son butin, et le chemin entre les deux
  heist: [
    [arc(0.56, 0.94), ""],
    [arc(0.06, 0.44), "fire"],
  ],
  // Un gros contre plein de petits
  colossus: [
    [arc(0.32, 0.68), "fire"],
    ...[0.71, 0.8, 0.89, 0.98, 1.07, 1.16, 1.25].map(
      (at) => [arc(at, at + 0.05), ""] as const,
    ),
  ],
  // Deux manches, et un repère au milieu
  escort: [
    [arc(0.03, 0.47), ""],
    [arc(0.53, 0.97), "fire"],
  ],
  // Encerclé
  horde: parts(8).map((path) => [path, "ill"] as const),
};
const TICKS = Array.from(
  { length: 60 },
  (_, i) => `M${at(i / 60, 52)}L${at(i / 60, i % 5 ? 55 : 58)}`,
).join("");

/** Un cadran qui montre la règle du mode */
@Component({
  selector: "app-mode-dial",
  template: `
    <svg viewBox="-60 -60 120 120">
      <path class="ticks" [attr.d]="ticks" />
      @for (one of dials[mode()]; track $index) {
        <path [attr.d]="one[0]" [attr.class]="one[1]" />
      }
      @switch (mode()) {
        @case ("solo") {
          <path
            class="mark"
            d="M0-15A15 15 0 0 1 0 15 15 15 0 0 1 0-15M0-22V-9M0 22V9M-22 0H-9M22 0H9M0-3.500A3.500 3.500 0 0 1 0 3.500 3.500 3.500 0 0 1 0-3.500"
          />
        }
        @case ("teams") {
          <text class="us" x="-6">12</text>
          <text>:</text>
          <text class="fire" x="6">9</text>
        }
        @case ("survival") {
          <path
            class="heart"
            d="M0 20C-19 6-24-3-22-11A11.500 11.500 0 0 1 0-12 11.500 11.500 0 0 1 22-11C24-3 19 6 0 20Z"
          />
          <text y="-1">3</text>
        }
        @case ("hourglass") {
          <path
            class="sand"
            d="M-15-22H15M-15 22H15M-11-20C-11-6-2-5-2 0S-11 6-11 20M11-20C11-6 2-5 2 0S11 6 11 20"
          />
          <path class="grain" d="M-7 18H7L0 9ZM-6-9H6L0-3Z" />
        }
        @case ("zones") {
          <text>A·B·C</text>
        }
        @case ("virus") {
          <path
            class="germ"
            d="M0-12A12 12 0 0 1 0 12 12 12 0 0 1 0-12M0-12V-23M0 12V23M-12 0H-23M12 0H23M-8.500-8.500-16-16M8.500 8.500 16 16M-8.500 8.500-16 16M8.500-8.500 16-16"
          />
        }
        @case ("heist") {
          <path
            class="sand"
            d="M-7-12C-24 0-23 20-12 20H12C23 20 24 0 7-12ZM-7-12-11-22 0-18 11-22 7-12"
          />
          <path class="grain" d="M0-4 9 5 0 14-9 5Z" />
        }
        @case ("colossus") {
          <path
            class="giant"
            d="M-13 22V4L-20-6-13-14H13L20-6 13 4V22M0 22V9M-6-14V-23H6V-14"
          />
        }
        @case ("escort") {
          <path
            class="shield"
            d="M0-22 18-15 16 5 0 20-16 5-18-15ZM-8 1H8M-6 1C-6-11 6-11 6 1M0-8V-13"
          />
        }
        @case ("horde") {
          <path
            class="tomb"
            d="M-15 20V-6A15 15 0 0 1 15-6V20M-22 20H22M0-9V9M-7-3H7"
          />
        }
        @default {
          <text>0:32</text>
        }
      }
    </svg>
  `,
  styles: `
    :host {
      display: block;
      min-height: 0;
    }
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }
    path {
      fill: none;
      stroke: var(--accent);
      stroke-width: 7;
    }
    .ticks {
      stroke: var(--line);
      stroke-width: 1;
    }
    .off {
      stroke: #35e0ff33;
    }
    path.fire {
      stroke: #ff8a1a;
    }
    .gold,
    .sand {
      stroke: #ffc53a;
    }
    .sand {
      stroke-width: 3.5;
    }
    .grain {
      stroke: none;
      fill: #ff9d2a;
    }
    .ill,
    .germ {
      stroke: #8dff3a;
    }
    .germ {
      stroke-width: 4;
    }
    .shield {
      stroke: #ffd23a;
      stroke-width: 3.4;
    }
    .giant {
      stroke: #ff8a1a;
      stroke-width: 4;
    }
    .tomb {
      stroke: var(--text);
      stroke-width: 4;
    }
    .mark {
      stroke: var(--text);
      stroke-width: 4;
    }
    .heart {
      stroke: #ff3b4e;
      stroke-width: 4;
    }
    text {
      fill: var(--text);
      font-size: 21px;
      font-weight: 700;
      text-anchor: middle;
      dominant-baseline: central;
    }
    .us {
      text-anchor: end;
    }
    text.fire {
      fill: #ff8a1a;
      text-anchor: start;
    }
  `,
  host: { "aria-hidden": "true" },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ModeDialComponent {
  readonly mode = input.required<GameMode>();
  protected readonly dials = DIALS;
  protected readonly ticks = TICKS;
}
