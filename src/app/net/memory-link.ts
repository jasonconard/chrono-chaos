import { type LinkInfo, WireLink } from "./link";

interface Weather {
  /** Trajet (s), et part de hasard en plus */
  readonly delay: number;
  readonly jitter: number;
  /** Part de messages perdus sur la voie rapide */
  readonly loss: number;
}

/** Un réseau dans la mémoire, pour les tests : retard, désordre et pertes */
export class Airwaves {
  now = 0;
  private flights: { at: number; land: () => void }[] = [];

  constructor(
    readonly weather: Weather,
    readonly random: () => number,
  ) {}

  fly(at: number, land: () => void): void {
    this.flights.push({ at, land });
  }

  advance(dt: number): void {
    this.now += dt;
    const due = this.flights.filter(({ at }) => at <= this.now);
    this.flights = this.flights.filter(({ at }) => at > this.now);
    due.sort((a, b) => a.at - b.at).forEach(({ land }) => land());
  }
}

export class MemoryLink extends WireLink {
  private other: MemoryLink | null = null;
  private lastSure = 0;

  private constructor(private readonly air: Airwaves) {
    super();
  }

  static pair(air: Airwaves): [MemoryLink, MemoryLink] {
    const [a, b] = [new MemoryLink(air), new MemoryLink(air)];
    a.other = b;
    b.other = a;
    return [a, b];
  }

  info(): Promise<LinkInfo> {
    return Promise.resolve({ ping: null, relay: false });
  }

  protected post(sure: boolean, text: string): void {
    const { air, other } = this;
    const { delay, jitter, loss } = air.weather;
    if (!sure && air.random() < loss) {
      return;
    }
    let at = air.now + delay + jitter * air.random();
    if (sure) {
      // (la voie sûre garde l'ordre)
      at = this.lastSure = Math.max(at, this.lastSure + 1e-6);
    }
    air.fly(at, () => other?.receive(text));
  }

  protected shut(): void {
    const { air, other } = this;
    air.fly(air.now + air.weather.delay, () => other?.end());
  }
}
