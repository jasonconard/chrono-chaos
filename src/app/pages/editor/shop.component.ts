import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  output,
  signal,
} from "@angular/core";
import type { HouseSpec } from "../../craft/house-list";
import type { Lot } from "../../craft/lots";
import type { Module } from "../../craft/modules";
import type { ObjectSpec } from "../../craft/objects";
import { IconComponent, type IconName } from "../../shared/icon.component";
import { DecorBandComponent } from "./decor-band.component";
import { EditorState, type Tab } from "./editor-state";
import { GadgetsBandComponent } from "./gadgets-band.component";
import { GadgetsState } from "./gadgets-state";
import { HouseState } from "./house-state";
import { HousesBandComponent } from "./houses-band.component";
import { PointsBandComponent } from "./points-band.component";
import { PointsState } from "./points-state";
import { QuestBandComponent } from "./quest-band.component";
import { RoomsBandComponent } from "./rooms-band.component";
import { TerrainBandComponent } from "./terrain-band.component";
import { TerrainState } from "./terrain-state";

export const TABS: readonly {
  readonly id: Tab;
  readonly name: string;
  readonly icon: IconName;
}[] = [
  { id: "rooms", name: "Salles", icon: "rooms" },
  { id: "houses", name: "Bâtiments", icon: "house" },
  { id: "decor", name: "Décor", icon: "chair" },
  { id: "play", name: "Jeu", icon: "swords" },
  { id: "quest", name: "Défi", icon: "trophy" },
  { id: "works", name: "Mécanismes", icon: "gear" },
  { id: "land", name: "Terrain", icon: "land" },
];

/** Tout ce qu'on peut poser, par onglets : en bas au téléphone, à gauche à l'ordinateur */
@Component({
  selector: "app-shop",
  imports: [
    DecorBandComponent,
    GadgetsBandComponent,
    HousesBandComponent,
    IconComponent,
    PointsBandComponent,
    QuestBandComponent,
    RoomsBandComponent,
    TerrainBandComponent,
  ],
  template: `
    <div class="tabs">
      <div role="group" aria-label="À poser">
        @for (one of tabs; track one.id) {
          <button
            class="tab"
            type="button"
            [attr.aria-pressed]="state.tab() === one.id"
            [class.off]="
              (one.id === 'houses' && houses.off()) ||
              (one.id === 'land' && land.off())
            "
            (click)="turn(one.id)"
          >
            <app-icon [name]="one.icon" />{{ one.name }}
          </button>
        }
      </div>
      @if (!wide()) {
        <button
          class="button fold"
          type="button"
          [attr.aria-label]="
            folded() ? 'Montrer ce qu’on peut poser' : 'Replier'
          "
          [attr.aria-expanded]="!folded()"
          (click)="folded.set(!folded())"
        >
          <app-icon [name]="folded() ? 'up' : 'down'" />
        </button>
      }
    </div>
    @if (wide() || !folded()) {
      <div class="band">
        @switch (state.tab()) {
          @case ("rooms") {
            <app-rooms-band (picked)="room.emit($event)" />
          }
          @case ("houses") {
            <app-houses-band (taken)="house.emit($event)" />
          }
          @case ("decor") {
            <app-decor-band (taken)="thing.emit($event)" />
          }
          @case ("play") {
            <app-points-band />
          }
          @case ("quest") {
            <app-quest-band (tried)="tried.emit()" />
          }
          @case ("works") {
            <app-gadgets-band />
          }
          @case ("land") {
            <app-terrain-band />
          }
        }
      </div>
    }
  `,
  styles: `
    :host {
      display: block;
    }
    .tabs {
      position: absolute;
      inset: auto var(--bar-x) 100%;
      display: flex;
      align-items: end;
      gap: 22px;
      pointer-events: none;

      > * {
        pointer-events: auto;
      }
    }
    .tabs > div {
      display: flex;
    }
    // (48 px à toucher, 40 px dessinés)
    .tab {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      min-width: 118px;
      height: 48px;
      margin-right: -10px;
      padding: 8px 24px 0 18px;
      border: 0;
      background: none;
      font: inherit;
      font-size: 0.92rem;
      font-weight: 700;
      color: inherit;
      cursor: pointer;

      &::before {
        content: "";
        position: absolute;
        inset: 8px 0 0;
        z-index: -1;
        clip-path: polygon(14px 0, 100% 0, calc(100% - 14px) 100%, 0 100%);
        background: linear-gradient(#0a2236, #0a2236) 50% / calc(100% - 4px)
          calc(100% - 3px) no-repeat var(--line);
      }

      app-icon {
        color: var(--accent);
      }

      &[aria-pressed="true"] {
        color: var(--ink);

        &::before {
          background: var(--accent);
        }

        app-icon {
          color: inherit;
        }
      }

      &.off:not([aria-pressed="true"]) {
        color: var(--dim);

        app-icon {
          opacity: 0.4;
        }
      }

      &:focus-visible {
        outline: none;

        &::before {
          background: linear-gradient(#0b5a76, #0b5a76) 50% / calc(100% - 6px)
            calc(100% - 5px) no-repeat #fff;
        }
        color: #fff;
      }
    }
    .tabs > div {
      isolation: isolate;
    }
    .fold {
      --corner: 10px;
      width: 48px;
      min-height: 48px;
      margin-bottom: 6px;
      padding: 0;
      font-size: 1.15rem;
    }
    @media (min-width: 1100px) and (min-height: 560px) {
      .tabs {
        position: static;
        margin-bottom: 14px;

        > div {
          flex: 1;
          flex-wrap: wrap;
          row-gap: 6px;
        }
      }
      // (deux par ligne)
      .tab {
        flex: 1 0 46%;
        min-width: 0;
        padding-inline: 10px;

        &:nth-child(even) {
          margin-right: 0;
        }
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ShopComponent {
  readonly wide = input.required<boolean>();
  readonly room = output<Module>();
  readonly house = output<HouseSpec>();
  readonly thing = output<ObjectSpec | Lot>();
  /** On va tenter le défi de la carte */
  readonly tried = output<void>();
  protected readonly state = inject(EditorState);
  protected readonly houses = inject(HouseState);
  protected readonly land = inject(TerrainState);
  private readonly points = inject(PointsState);
  private readonly works = inject(GadgetsState);
  protected readonly tabs = TABS;
  readonly folded = signal(false);

  protected turn(tab: Tab) {
    this.points.brush.set(null);
    this.works.brush.set(null);
    if (tab !== "works" && this.works.chosen()) {
      this.state.choose(null);
    }
    this.land.use(null);
    this.state.tab.set(tab);
    // (sous terre, il n'y a rien à sculpter)
    if (tab === "land" && this.state.level() < 0) {
      this.state.level.set(0);
    }
    this.folded.set(false);
  }
}
