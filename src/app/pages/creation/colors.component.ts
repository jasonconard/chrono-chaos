import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  computed,
  inject,
  input,
  linkedSignal,
  output,
  signal,
} from "@angular/core";
import {
  type Notches,
  PALETTES,
  type PaletteId,
  hexOf,
  notchesOf,
} from "../../game/look-colors";
import type { Dyed } from "../../game/look-draft";
import { IconComponent } from "../../shared/icon.component";
import type { Hex, Slot } from "../../sim/look";

/** Une couleur à régler, et sa valeur */
export interface Target {
  readonly id: Dyed;
  readonly hex: Hex;
}

const NAMES: Readonly<Record<Dyed, string>> = {
  ...{ peau: "Peau", cheveux: "Cheveux", iris: "Iris", levres: "Lèvres" },
  ...{ paupieres: "Paupières", tissu1: "Tissu", tissu2: "Détails" },
};
const GAUGES = [
  { key: "hue", name: "Teinte", min: 0, max: 350, step: 10, unit: "°" },
  { key: "vivid", name: "Éclat", min: 0, max: 100, step: 5, unit: "%" },
  { key: "light", name: "Clarté", min: 5, max: 95, step: 5, unit: "%" },
] as const;

/** Les couleurs d'une famille : une palette, ou trois jauges pour toutes les autres */
@Component({
  selector: "app-colors",
  imports: [IconComponent],
  template: `
    <div class="targets" role="group" aria-label="Couleur à changer">
      @for (target of targets(); track target.id) {
        <button
          type="button"
          [attr.aria-pressed]="target.id === current()?.id"
          (click)="chosen.set(target.id)"
        >
          <i [style.background]="target.hex"></i>{{ names()[target.id] }}
        </button>
      }
      <button
        type="button"
        [attr.aria-pressed]="free()"
        (click)="free.set(!free())"
      >
        <app-icon name="sliders" />Libre
      </button>
    </div>
    @if (current(); as target) {
      @if (free()) {
        <div class="gauges">
          @for (gauge of gauges(); track gauge.key) {
            <label>
              {{ gauge.name }}
              <input
                type="range"
                [min]="gauge.min"
                [max]="gauge.max"
                [step]="gauge.step"
                [value]="gauge.value"
                [style.--track]="gauge.track"
                [attr.aria-valuetext]="gauge.value + ' ' + gauge.unit"
                (input)="slide(gauge.key, $event)"
              />
            </label>
          }
        </div>
      } @else {
        <div
          class="palette"
          role="group"
          [attr.aria-label]="'Palette : ' + names()[target.id]"
        >
          @for (swatch of palette(); track swatch[0]) {
            <button
              type="button"
              [attr.aria-label]="swatch[1]"
              [attr.title]="swatch[1]"
              [attr.aria-pressed]="swatch[0] === target.hex.toLowerCase()"
              [style.--color]="swatch[0]"
              (click)="painted.emit({ id: target.id, hex: swatch[0] })"
            ></button>
          }
        </div>
      }
    }
  `,
  styleUrls: ["../../shared/gauge.scss", "./colors.component.scss"],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ColorsComponent {
  readonly targets = input.required<readonly Target[]>();
  readonly painted = output<Target>();
  /** La même, tirée des jauges : elles glissent */
  readonly mixed = output<Target>();
  readonly slot = input.required<Slot>();
  /** (le tissu d'une coiffure sert à ses mèches) */
  protected readonly names = computed(() =>
    this.slot() === "coiffure" ? { ...NAMES, tissu1: "Mèches" } : NAMES,
  );
  protected readonly free = signal(false);
  protected readonly chosen = signal<Dyed | null>(null);
  protected readonly current = computed(
    () =>
      this.targets().find(({ id }) => id === this.chosen()) ??
      this.targets()[0],
  );
  protected readonly palette = computed(() => {
    const id = this.current()?.id;
    const cloth = !id || id === "tissu1" || id === "tissu2";
    const strands = id === "tissu1" && this.slot() === "coiffure";
    const key: PaletteId = strands ? "cheveux" : cloth ? "tissu" : id;
    return PALETTES[key];
  });
  /** (un gris n'a plus de teinte : on garde celle de la jauge) */
  private readonly notches = linkedSignal<Hex, Notches>({
    source: () => this.current()?.hex ?? "#808080",
    computation: (hex, before) =>
      before && hexOf(before.value) === hex ? before.value : notchesOf(hex),
  });
  protected readonly gauges = computed(() => {
    const now = this.notches();
    return GAUGES.map((gauge) => {
      const { key, min, max } = gauge;
      const stops = Array.from({ length: 13 }, (_, i) =>
        hexOf({ ...now, [key]: min + ((max - min) * i) / 12 }),
      );
      // (la teinte se montre vive, même sur une couleur pâle ou sombre)
      const shown =
        key === "hue"
          ? stops.map((_, i) =>
              hexOf({ hue: (max * i) / 12, vivid: 85, light: 55 }),
            )
          : stops;
      const track = `linear-gradient(90deg, ${shown.join()})`;
      return { ...gauge, value: now[key], track };
    });
  });

  constructor() {
    const page = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    // (sur un petit écran, la couleur portée peut être sur la dernière ligne)
    afterRenderEffect(() => {
      if (this.free() || !this.palette()) {
        return;
      }
      const list = page.querySelector(".palette");
      const swatch = list?.querySelector("[aria-pressed=true]");
      if (list && swatch) {
        const below =
          swatch.getBoundingClientRect().bottom -
          list.getBoundingClientRect().bottom;
        list.scrollTop += Math.max(0, below);
      }
    });
  }

  protected slide(key: keyof Notches, event: Event) {
    const value = (event.target as HTMLInputElement).valueAsNumber;
    this.notches.set({ ...this.notches(), [key]: value });
    const { id } = this.current()!;
    this.mixed.emit({ id, hex: hexOf(this.notches()) });
  }
}
