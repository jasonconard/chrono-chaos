import { Actions, Device, Source, emptyActions } from "./actions";

/** Réunit les périphériques en un seul jeu d'actions */
export class Controls {
  /** Le dernier utilisé : il décide de ce que montre le HUD */
  device: Device;
  private readonly out = emptyActions();

  constructor(
    private readonly sources: readonly Source[],
    initial: Device = "keyboard",
  ) {
    this.device = initial;
  }

  /** L'objet rendu est réutilisé à chaque lecture */
  read(dt: number): Readonly<Actions> {
    const { out } = this;
    out.moveX = out.moveY = out.yaw = out.pitch = 0;
    out.fire =
      out.crouch =
      out.cover =
      out.jump =
      out.reload =
      out.switchWeapon =
      out.pause =
        false;
    for (const source of this.sources) {
      if (source.poll(dt, out)) {
        this.device = source.device;
      }
    }
    const length = Math.hypot(out.moveX, out.moveY);
    if (length > 1) {
      out.moveX /= length;
      out.moveY /= length;
    }
    return out;
  }

  enable(on: boolean): void {
    this.sources.forEach((source) => source.enable(on));
  }

  dispose(): void {
    this.sources.forEach((source) => source.dispose());
  }
}
