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
  close: "M6 6l12 12M18 6L6 18",
  check: "M5 12.5l4.5 4.5L19 7.5",
  undo: "M4 9h10a5 5 0 0 1 0 10H9M8 5L4 9l4 4",
  redo: "M20 9H10a5 5 0 0 0 0 10h5M16 5l4 4-4 4",
  edit: "M5 19l1-4L16.5 4.5l3 3L9 18zM14 7l3 3",
  copy: "M9 8h10v12H9zM5 16V4h10",
  trash: "M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10.5 11v5M13.5 11v5",
  gear: "M9.6 5.8L9.9 3.1L14.1 3.1L14.4 5.8L14.7 6.0L16.8 4.2L19.8 7.2L18.0 9.3L18.2 9.6L20.9 9.9L20.9 14.1L18.2 14.4L18.0 14.7L19.8 16.8L16.8 19.8L14.7 18.0L14.4 18.2L14.1 20.9L9.9 20.9L9.6 18.2L9.3 18.0L7.2 19.8L4.2 16.8L6.0 14.7L5.8 14.4L3.1 14.1L3.1 9.9L5.8 9.6L6.0 9.3L4.2 7.2L7.2 4.2L9.3 6.0zM12 9.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 1 0 0-5.6",
  map: "M4 6.5l5.5-2 5 2 5.5-2v13l-5.5 2-5-2-5.5 2zM9.5 4.5v13M14.5 6.5v13",
  swords:
    "M5 4l11 11M19 4L8 15M13.5 17.5l4-4M10.5 17.5l-4-4M16 16l3.5 3.5M8 16l-3.5 3.5",
  swap: "M4 8.5h15M15.5 5L19 8.5 15.5 12M20 15.5H5M8.5 12L5 15.5 8.5 19",
  body: "M12 3a1.8 1.8 0 1 0 0 3.6A1.8 1.8 0 0 0 12 3M5 9.5h14M10 10v11M14 10v11M10.5 15.5h3",
  face: "M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 1 0 0-17M9 10h.01M15 10h.01M8.5 14.5c1.8 2 5.2 2 7 0",
  scissors:
    "M6.5 4.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 1 0 0-5M6.5 14.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 1 0 0-5M8.7 8.3L20 17M8.7 15.7L20 7",
  hanger:
    "M9.5 6.5a2.5 2.5 0 1 1 3.8 2.1c-.8.5-1.3 1-1.3 2.2L3.5 18h17L12 10.8",
  mask: "M5 5h14v7c0 4.5-3 7.5-7 8.5-4-1-7-4-7-8.5zM9 10h.01M15 10h.01M9 14.5c1.8 1.6 4.2 1.6 6 0",
  run: "M14.5 3.5a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 1 0 0-3.2M6 10.5l4-2.5 3.5 1.5-2.5 5 3.5 2.5V21M10.5 15L8 18.5H4.5M13.5 9.5l2 2.5H19",
  lock: "M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3M12 14.5v2",
  wait: "M7 4h10M7 20h10M8 4c0 4 1.5 6 4 8 2.5-2 4-4 4-8M8 20c0-4 1.5-6 4-8 2.5 2 4 4 4 8",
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
