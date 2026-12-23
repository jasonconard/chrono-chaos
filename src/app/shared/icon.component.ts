import { ChangeDetectionStrategy, Component, input } from "@angular/core";

/** Tracés de 24 × 24, dessinés au trait */
const ICONS = {
  play: "M8 5v14l11-7z",
  group:
    "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M2.5 19c.5-3.5 3-5 6.5-5s6 1.5 6.5 5M16 4.5a3.5 3.5 0 0 1 0 6.2M17.5 14.3c2.3.6 3.7 2.1 4 4.7",
  target:
    "M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 1 0 0-9M12 12h.01",
  sliders:
    "M4 7h8M18 7h2M4 17h2M12 17h8M15 4.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 1 0 0-5M9 14.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 1 0 0-5",
  back: "M20 12H5M11 5.5 4.5 12l6.5 6.5",
  reset: "M5 12a7 7 0 1 0 2-5L5 9M5 4v5h5",
  sound:
    "M4 9.5v5h3.5l4.5 4v-13l-4.5 4zM15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11",
  exit: "M10 4H5v16h5M10 12h10M16 8l4 4-4 4",
  enter: "M14 4h5v16h-5M4 12h10M10 8l4 4-4 4",
  person:
    "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4.5 20c.6-3.8 3.3-5.5 7.5-5.5s6.9 1.7 7.5 5.5",
  share:
    "M8.3 10.7l7.4-4M8.3 13.3l7.4 4M6 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 1 0 0-5M18 3a2.5 2.5 0 1 0 0 5 2.5 2.5 0 1 0 0-5M18 16a2.5 2.5 0 1 0 0 5 2.5 2.5 0 1 0 0-5",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  next: "M9 5.5l6.5 6.5L9 18.5",
  arcade:
    "M7 7h10a4 4 0 0 1 4 4.5l-.6 4.3a2.4 2.4 0 0 1-4.3 1L14.5 15h-5L7.9 16.8a2.4 2.4 0 0 1-4.3-1L3 11.5A4 4 0 0 1 7 7M8 9.7v3M6.5 11.2h3M15.5 10.5h.01M17.5 12.3h.01",
  install: "M12 4v11M7 10.5l5 5 5-5M5 20h14",
  heart:
    "M12 20c-6-4.5-8.5-7.5-8.5-11A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8.5 2c0 3.5-2.5 6.5-8.5 11z",
  shield: "M12 3.5l7.5 2.5v5.5c0 4.5-3 7.5-7.5 9-4.5-1.5-7.5-4.5-7.5-9V6z",
  trophy:
    "M8 4h8v6a4 4 0 0 1-8 0zM8 6H4.5c0 3 1.2 4.5 3.7 5M16 6h3.5c0 3-1.2 4.5-3.7 5M12 14v5M8.5 20h7",
  dice: "M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1M8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01",
} as const;

export type IconName = keyof typeof ICONS;

@Component({
  selector: "app-icon",
  template: `<svg viewBox="0 0 24 24"><path [attr.d]="paths[name()]" /></svg>`,
  styles: `
    :host {
      display: inline-grid;
      flex: none;
      width: 1.35em;
      height: 1.35em;
    }
    svg {
      fill: none;
      stroke: currentcolor;
      stroke-width: 2.4;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
  `,
  host: { "aria-hidden": "true" },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IconComponent {
  readonly name = input.required<IconName>();
  protected readonly paths = ICONS;
}
