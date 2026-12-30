import type { SoundName } from "../audio/sounds";
import type { Fighter } from "../sim/fighter";
import { scalds } from "../sim/kettle";
import type { World } from "../sim/world";

/** Ce qu'il faut au monstre pour se faire entendre */
export interface Stagehand {
  /** `lasts` : l'alerte reste tant qu'elle répond oui */
  alert(text: string, lasts: () => boolean): void;
  say(text: string): void;
  hear(at: { x: number; z: number }, name: SoundName): void;
  jolt(): void;
}

/** Marge où l'on se croit déjà dans la bande (m) */
const NEAR = 0.3;

/** Le monstre de l'enseigne raconté au joueur : ses cris, son jet, et l'alerte à ceux d'en dessous */
export class KettleShow {
  private blowing = false;
  private warned = false;

  constructor(
    private readonly world: Pick<World, "me" | "kettle">,
    private readonly hand: Stagehand,
  ) {}

  growl(by: Fighter): void {
    const { me, kettle } = this.world;
    this.hand.hear(kettle!.spot.eye, "roar");
    if (by !== me && !this.exposed()) {
      this.hand.say(`${by.name} a réveillé la pieuvre`);
    }
  }

  update(): void {
    const { kettle } = this.world;
    if (!kettle) {
      return;
    }
    const blowing = kettle.mode === "blow";
    if (blowing && !this.blowing) {
      this.hand.hear(kettle.spot.spout, "geyser");
    }
    this.blowing = blowing;
    const exposed = this.exposed();
    if (exposed && !this.warned) {
      this.hand.jolt();
      this.hand.alert("Vapeur ! Quittez la chaussée", () => this.exposed());
    }
    this.warned = exposed;
  }

  private exposed(): boolean {
    const { me, kettle } = this.world;
    return me.alive && scalds(kettle, me.body, NEAR);
  }
}
