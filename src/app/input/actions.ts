export type Device = "touch" | "keyboard" | "gamepad";

/** Ce que le jeu lit à chaque image. Aucun périphérique au-delà d'ici. */
export interface Actions {
  /** -1 à 1 : vers la droite, vers l'avant */
  moveX: number;
  moveY: number;
  /** Rotation du regard depuis la dernière lecture (rad) : gauche et haut positifs */
  yaw: number;
  pitch: number;
  /** Tenu */
  fire: boolean;
  crouch: boolean;
  cover: boolean;
  /** Vrai une seule fois par appui */
  jump: boolean;
  reload: boolean;
  switchWeapon: boolean;
  /** Ouvrir ou fermer la porte d'à côté */
  use: boolean;
  pause: boolean;
}

export const emptyActions = (): Actions => ({
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{
    fire: false,
    crouch: false,
    cover: false,
    jump: false,
    reload: false,
    switchWeapon: false,
    use: false,
    pause: false,
  },
});

export interface Source {
  readonly device: Device;
  /** La vitesse de visée ne la concerne pas : elle a son propre réglage */
  readonly steady?: boolean;
  /** Ajoute ses actions à `out` ; vrai si le joueur s'en sert */
  poll(dt: number, out: Actions): boolean;
  /** Coupé pendant la pause. Tout ce qui était tenu est lâché. */
  enable(on: boolean): void;
  dispose(): void;
}
