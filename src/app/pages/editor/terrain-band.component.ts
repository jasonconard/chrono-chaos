import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
} from "@angular/core";
import { ERAS, type Era } from "../../craft/blueprint";
import { IconComponent, type IconName } from "../../shared/icon.component";
import {
  type LandTool,
  type Radius,
  TerrainState,
  metres,
} from "./terrain-state";

interface Soil {
  readonly name: string;
  readonly tones: readonly [string, string];
}

/** Les outils, dans l'ordre de la bande (écran 17) */
const TOOLS: readonly {
  readonly id: LandTool;
  readonly name: string;
  readonly icon: IconName;
  /** Comment s'en servir, quand il n'a pas de réglage */
  readonly about: string;
}[] = [
  {
    ...{ id: "mound", name: "Plateau", icon: "mesa" },
    about: "Tracez-le, ou touchez où le poser",
  },
  {
    ...{ id: "ramp", name: "Rampe", icon: "slope" },
    about: "Touchez le bord d’un plateau ou d’une fosse : elle s’y colle",
  },
  {
    ...{ id: "pit", name: "Creuser", icon: "pit" },
    about: "Tracez la fosse sur le terrain",
  },
  {
    ...{ id: "soften", name: "Adoucir", icon: "bump" },
    about: "Passez sur un bord : il devient une pente",
  },
  {
    ...{ id: "pool", name: "Eau", icon: "water" },
    about: "Tracez le bassin sur le terrain",
  },
  {
    ...{ id: "paint", name: "Peindre", icon: "roller" },
    about: "Passez sur le sol à peindre",
  },
  {
    ...{ id: "grass", name: "Herbes", icon: "grass" },
    about: "Passez où elles doivent pousser",
  },
  {
    ...{ id: "fence", name: "Clôture", icon: "rail" },
    about: "Tirez un trait : on l’enjambe, et les balles passent",
  },
  {
    ...{ id: "flat", name: "Aplanir", icon: "flatten" },
    about: "Passez dessus : tout revient à plat",
  },
];
/** Le nom de chaque sol, et ses deux tons (soils.ts) */
const NAMED: Readonly<Record<Era, Soil>> = {
  town: { name: "Sable", tones: ["#d9a86a", "#c08f55"] },
  castle: { name: "Neige", tones: ["#dfe6f2", "#c3cfe3"] },
  tower: { name: "Béton", tones: ["#a2a6ae", "#7e828b"] },
  alley: { name: "Bitume", tones: ["#5a5d69", "#454752"] },
  planet: { name: "Terre rouge", tones: ["#ce7850", "#aa5a40"] },
  manor: { name: "Mousse", tones: ["#6a7e44", "#4f6337"] },
};
/** Celui de l'horizon d'abord, puis dans l'ordre où la carte les enregistre */
const SOILS: readonly Soil[] = [
  { name: "D’origine", tones: ["#0a2236", "#35e0ff"] },
  ...ERAS.map((era) => NAMED[era]),
];
const SIZES: readonly { readonly id: Radius; readonly name: string }[] = [
  { id: 1, name: "Fin" },
  { id: 2, name: "Moyen" },
  { id: 3, name: "Large" },
];

/** Les outils du terrain, et les réglages de celui qu'on a pris */
@Component({
  selector: "app-terrain-band",
  imports: [IconComponent],
  template: `
    @if (land.off(); as why) {
      <p>{{ why }}</p>
    } @else {
      <div class="how">
        @switch (land.tool()) {
          @case (null) {
            <span>
              Prenez un outil, ou touchez un relief de la maquette pour le
              changer.
            </span>
          }
          @case ("mound") {
            <div role="group" aria-label="Hauteur">
              @for (one of highs; track one) {
                <button
                  class="slant"
                  type="button"
                  [attr.aria-pressed]="land.high() === one"
                  (click)="land.high.set(one)"
                >
                  {{ metres(one) }}
                </button>
              }
            </div>
            <span>3,8 m : un étage, où l’on peut bâtir</span>
          }
          @case ("pit") {
            <div role="group" aria-label="Profondeur">
              @for (one of lows; track one) {
                <button
                  class="slant"
                  type="button"
                  [attr.aria-pressed]="land.low() === one"
                  (click)="land.low.set(one)"
                >
                  {{ metres(one) }}
                </button>
              }
            </div>
            <span>{{ about() }}</span>
          }
          @case ("pool") {
            <div role="group" aria-label="Profondeur">
              <button
                class="slant wide"
                type="button"
                [attr.aria-pressed]="!land.deep()"
                (click)="land.deep.set(false)"
              >
                On patauge
              </button>
              <button
                class="slant wide"
                type="button"
                [attr.aria-pressed]="land.deep()"
                (click)="land.deep.set(true)"
              >
                On s’y noie
              </button>
            </div>
            <span>{{ about() }}</span>
          }
          @default {
            @if (land.brushing()) {
              <div role="group" aria-label="Taille du pinceau">
                @for (one of sizes; track one.id) {
                  <button
                    class="slant"
                    type="button"
                    [attr.aria-pressed]="land.radius() === one.id"
                    [attr.aria-label]="one.name"
                    [title]="one.name"
                    (click)="land.radius.set(one.id)"
                  >
                    <i [style.--dot.px]="6 + one.id * 6"></i>
                  </button>
                }
              </div>
            }
            @if (land.tool() === "paint") {
              <div class="soils" role="group" aria-label="Sol">
                @for (one of soils; track one.name) {
                  <button
                    type="button"
                    [style.--a]="one.tones[0]"
                    [style.--b]="one.tones[1]"
                    [attr.aria-pressed]="land.soil() === $index"
                    [attr.aria-label]="one.name"
                    [title]="one.name"
                    (click)="land.soil.set($index)"
                  >
                    <i></i>
                  </button>
                }
              </div>
              <span class="soil">{{ soils[land.soil()]!.name }}</span>
            } @else {
              @if (land.tool() === "grass") {
                <button
                  class="slant wide"
                  type="button"
                  [attr.aria-pressed]="land.mowing()"
                  (click)="land.mowing.set(!land.mowing())"
                >
                  <app-icon name="rubber" />Gomme
                </button>
              }
              <span>{{ about() }}</span>
            }
          }
        }
      </div>
      <div class="tools" role="group" aria-label="Outils du terrain">
        @for (one of tools; track one.id) {
          <button
            class="cut"
            type="button"
            [attr.aria-pressed]="land.tool() === one.id"
            [attr.aria-description]="one.about"
            (click)="land.use(land.tool() === one.id ? null : one.id)"
          >
            <app-icon [name]="one.icon" />
            <span>{{ one.name }}</span>
          </button>
        }
      </div>
    }
  `,
  styles: `
    :host {
      display: grid;
      gap: 7px;
    }
    p {
      margin: 0;
      font-weight: 600;
      color: var(--dim);
    }
    .how {
      display: flex;
      gap: 12px;
      align-items: center;
      min-height: 48px;

      > div {
        display: flex;
        flex: none;
      }

      > span {
        flex: 1;
        min-width: 0;
        font-size: 0.86rem;
        font-weight: 600;
        line-height: 1.2;
        color: var(--dim);
      }
    }
    .slant {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      min-width: 72px;
      min-height: 48px;
      padding: 0 12px;
      font-size: 0.9rem;
      font-weight: 700;

      i {
        width: var(--dot);
        height: var(--dot);
        border-radius: 50%;
        background: currentColor;
      }

      &.wide {
        min-width: 126px;
      }
    }
    .soils {
      gap: 0;

      button {
        display: grid;
        place-items: center;
        width: 48px;
        height: 48px;
        padding: 0;
        border: 0;
        background: none;
        cursor: pointer;
      }

      i {
        width: 38px;
        height: 38px;
        border: 2px solid #ffffff38;
        background: conic-gradient(
            var(--b) 25%,
            var(--a) 0 50%,
            var(--b) 0 75%,
            var(--a) 0
          )
          0 0 / 12px 12px;
      }

      [aria-pressed="true"] i {
        border-color: #fff;
        box-shadow: 0 0 0 2px var(--accent);
      }

      button:focus-visible {
        outline: none;

        i {
          border-color: #fff;
          box-shadow: 0 0 0 3px #fff;
        }
      }
    }
    .soil {
      color: var(--text) !important;
    }
    .tools {
      display: flex;
      gap: 6px;
      overflow-x: auto;
      scrollbar-width: none;

      button {
        --corner: 9px;
        display: flex;
        flex: 1 0 74px;
        flex-direction: column;
        align-items: center;
        justify-content: space-between;
        height: 66px;
        padding: 9px 2px 7px;
        font-size: 0.8rem;
        font-weight: 700;

        &[aria-pressed="true"] {
          --edge: #d5f8ff;
          --fill: #0b5a76;
          color: var(--text);
        }
      }

      app-icon {
        font-size: 1.5rem;
        color: var(--accent);
      }
    }
    @media (min-width: 1100px) and (min-height: 560px) {
      :host {
        gap: 14px;
      }
      .how {
        flex-wrap: wrap;
        order: 1;

        > span {
          flex-basis: 100%;
        }
      }
      .slant {
        min-width: 66px;

        &.wide {
          min-width: 134px;
        }
      }
      .how > .soils {
        flex: 1 1 100%;
        flex-wrap: wrap;
      }
      .tools {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        overflow: visible;

        button {
          height: 80px;
          padding-block: 14px 10px;
        }
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TerrainBandComponent {
  protected readonly land = inject(TerrainState);
  protected readonly metres = metres;
  protected readonly tools = TOOLS;
  protected readonly soils = SOILS;
  protected readonly sizes = SIZES;
  protected readonly highs = [1, 2, 3, 3.8] as const;
  protected readonly lows = [1, 2, 3] as const;
  protected readonly about = computed(
    () => TOOLS.find(({ id }) => id === this.land.tool())?.about ?? "",
  );
}
