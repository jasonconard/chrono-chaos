import type { Fighter } from "../sim/fighter";

/** Un passage à deux vitres, dans un mur le long de x : son milieu, au sol (m) */
export interface SliderSpot {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly wide: number;
  readonly high: number;
}

export interface Slider extends SliderSpot {
  /** 0 fermée, 1 ouverte */
  gap: number;
  /** Encore ouverte pour (s) */
  stay: number;
}

/** D'où elle voit venir (m), son temps d'ouverture, et d'attente (s) */
const [SEES, TIME, STAY] = [2.8, 0.3, 0.9];

/**
 * Des portes automatiques. Elles n'arrêtent ni un corps, ni une balle, ni un regard :
 * ouvertes avant qu'on y soit, elles ne sont que du décor, et chacun les bouge chez soi.
 */
export class Sliders {
  readonly doors: readonly Slider[];

  constructor(
    spots: readonly SliderSpot[],
    /** Elle se met à glisser : pour s'ouvrir, ou se refermer */
    private readonly onMove?: (door: Slider, opens: boolean) => void,
  ) {
    this.doors = spots.map((spot) => ({ ...spot, gap: 0, stay: 0 }));
  }

  update(dt: number, fighters: readonly Fighter[]): void {
    for (const door of this.doors) {
      const seen = fighters.some(
        ({ alive, body }) =>
          alive &&
          Math.abs(body.y - door.y) < 1.5 &&
          Math.abs(body.z - door.z) < SEES &&
          Math.abs(body.x - door.x) < door.wide / 2 + 0.6,
      );
      const was = door.stay > 0;
      door.stay = seen ? STAY : Math.max(0, door.stay - dt);
      const opens = door.stay > 0;
      if (opens !== was) {
        this.onMove?.(door, opens);
      }
      const way = opens ? 1 : -1;
      door.gap = Math.min(1, Math.max(0, door.gap + (way * dt) / TIME));
    }
  }
}
