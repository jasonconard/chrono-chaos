import type { CarSpot } from "./cars";
import type { WardSpot } from "./wards";
import type { KettleSpot } from "./kettle";
import type { Perch } from "./cats";
import type { HordeGate } from "./horde";
import type { DoorSpot } from "./doors";
import type { PaneSpot } from "./glass";
import type { KitKind } from "./kits";
import type { PropSpot } from "./props";
import type { TargetSpot } from "./targets";
import type { TrapSpot } from "./trap";
import type { TurretSpot } from "./turret";
import { BOW, PAIR, SLING, WeaponDef } from "./weapon";
import type { WorksSpec } from "./works";

/** Un bloc plein, aligné sur les axes. Mètres, y vers le haut. */
export interface Block {
  readonly min: readonly [x: number, y: number, z: number];
  readonly max: readonly [x: number, y: number, z: number];
  readonly look:
    | "floor"
    | "wall"
    | "crate"
    | "sand"
    | "plank"
    | "siding"
    | "stone"
    | "hay"
    | "rock";
  /** Pas dessinée : un modèle du décor est à sa place (design/town/) */
  readonly hidden?: true;
  /**
   * Des barreaux : arrêtent les corps, pas les balles, les regards ni les
   * explosions. On ne s'y cache pas.
   */
  readonly open?: true;
  /**
   * Une clôture à claire-voie (`fence`) arrête les corps, pas les balles ni les
   * regards. Hors de l'arène (`beyond`), un sol où retombent les balles perdues :
   * personne n'y va.
   */
  readonly edge?: "fence" | "beyond";
  /** Au bord du vide : on n'y monte pas juste en avançant, il faut sauter */
  readonly brink?: true;
  /** Une rampe : le dessus monte de min.y à max.y dans cette direction */
  readonly rise?: "x+" | "x-" | "z+" | "z-";
  /** Du terrain : on y est porté par son centre, sans marche d'une case à l'autre */
  readonly soil?: true;
  /**
   * Du terrain en pente : la hauteur de ses coins nord-ouest, nord-est, sud-ouest et
   * sud-est. Deux triangles, coupés du nord-est au sud-ouest.
   */
  readonly corners?: readonly [nw: number, ne: number, sw: number, se: number];
  /**
   * Il bouge (movers.ts) : tout l'espace qu'il parcourt. Les rangements par carreaux s'y
   * fient, `min` et `max` disent où il est maintenant.
   */
  readonly sweep?: Pick<Block, "min" | "max">;
}

/** Une nappe d'eau, vue de haut ; `y` : sa surface (m) */
export interface Water {
  readonly x0: number;
  readonly z0: number;
  readonly x1: number;
  readonly z1: number;
  readonly y: number;
}

/** Un endroit où se tenir, et le regard (0 : vers -z) */
export interface Spot {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yaw: number;
}

export interface Room {
  /** Choisit le ciel et la lumière ; `craft` : une carte faite de modules (craft/) */
  readonly id:
    | ("hall" | "town" | "castle" | "tower" | "alley" | "planet" | "manor")
    | "karaoke"
    | "craft";
  readonly blocks: readonly Block[];
  readonly spawn: Spot;
  /** Où réapparaître pendant une partie. Le premier est celui du joueur. */
  readonly spawns: readonly Spot[];
  readonly targets: readonly TargetSpot[];
  /** Où se ramassent les armes : la deuxième d'une paire, un arc, un lance-pierre */
  readonly pickups: readonly {
    readonly x: number;
    readonly y: number;
    readonly z: number;
    readonly gives: WeaponDef;
  }[];
  /** Où se ramassent les soins et les armures */
  readonly kits?: readonly {
    readonly x: number;
    readonly y: number;
    readonly z: number;
    readonly gives: KitKind;
  }[];
  /** Où se ramassent les bonus de quelques secondes (boosts.ts) */
  readonly boosts?: readonly {
    readonly x: number;
    readonly y: number;
    readonly z: number;
  }[];
  /** Les lieux à tenir, du plus central au plus lointain ; le sablier est au premier */
  readonly areas?: readonly {
    readonly x: number;
    readonly y: number;
    readonly z: number;
  }[];
  /** Les deux bases du magot, celle du premier camp d'abord */
  readonly bases?: readonly [
    { readonly x: number; readonly y: number; readonly z: number },
    { readonly x: number; readonly y: number; readonly z: number },
  ];
  /**
   * Les sols où l'on peut commencer (m, dans le monde) : les bots gardent la plus grande
   * zone d'un seul tenant. Sans lui, celle du niveau le plus bas, même une cave fermée.
   */
  readonly home?: (x: number, y: number, z: number) => boolean;
  /** Tout ce qui part de là compte, même coupé du reste (stealth.ts) */
  readonly apart?: boolean;
  /** Chance qu'un bot sans but change d'étage (0 à 1) */
  readonly climb?: number;
  /** Le coin où l'on traîne (voir le succès « Pilier de comptoir ») */
  readonly bar?: {
    readonly name: string;
    readonly min: Block["min"];
    readonly max: Block["max"];
  };
  /** Sous cette hauteur, on est tombé dans le vide : la chute est mortelle (m) */
  readonly abyss?: number;
  /** Où l'on patauge, et où l'on se noie (sim/water.ts) */
  readonly waters?: readonly Water[];
  /** Ce qui retombe, et à quelle vitesse (m/s²) ; sans elle, MOVE.gravity */
  readonly gravity?: number;
  /** Des chats à ne pas déranger (cats.ts) */
  readonly cats?: readonly Perch[];
  /** Une mitrailleuse fixe où s'installer (turret.ts) */
  readonly turret?: TurretSpot;
  /** Des tempêtes de sable s'y lèvent (storm.ts) */
  readonly storms?: true;
  /** Un orage gronde, et coupe parfois le courant (thunder.ts) */
  readonly thunder?: true;
  /** Une pièce piégée (trap.ts) */
  readonly trap?: TrapSpot;
  /** Par où arrive la horde (horde.ts) ; sans eux, ses départs */
  readonly hordes?: readonly HordeGate[];
  /** Les passages qu'un talisman ferme aux yōkai, et où l'on en trouve (wards.ts) */
  readonly wards?: readonly WardSpot[];
  readonly charms?: readonly {
    readonly x: number;
    readonly y: number;
    readonly z: number;
  }[];
  /** Sur une grande carte, la horde arrive à cette distance d'un joueur au plus (m) */
  readonly within?: number;
  /** De quelle hauteur un bot accepte de sauter (m) ; sans elle, 2,2 */
  readonly leap?: number;
  /** Les petits objets qui se cassent au tir. Ils n'arrêtent ni balle ni corps. */
  readonly props?: readonly PropSpot[];
  /** Les vitres, qui éclatent au premier tir */
  readonly panes?: readonly PaneSpot[];
  /** Les portes qu'on ouvre et qu'on ferme */
  readonly doors?: readonly DoorSpot[];
  /** Boutons, portes, plateformes, téléporteurs, tremplins (works.ts) */
  readonly works?: WorksSpec;
  /** Les voitures, qui explosent quand on tire sur le moteur (cars.ts) */
  readonly cars?: readonly CarSpot[];
  /** Un monstre plein de vapeur, qu'un tir réveille (kettle.ts) */
  readonly kettle?: KettleSpot;
  /** Un lustre qu'un tir fait tomber : sa place, le sol dessous et sa taille */
  readonly chandelier?: {
    readonly x: number;
    readonly z: number;
    readonly floor: number;
    readonly hung: number;
    readonly radius: number;
    /** Sa chaîne : où elle commence au-dessus de `hung`, et sa hauteur en haut (m) */
    readonly chain?: number;
    readonly top?: number;
  };
}

const box = (
  look: Block["look"],
  [x0, y0, z0]: [number, number, number],
  [x1, y1, z1]: [number, number, number],
  rise?: Block["rise"],
): Block => ({ look, min: [x0, y0, z0], max: [x1, y1, z1], rise });

/** Un départ tourné vers le centre */
export const facing = (x: number, y: number, z: number): Spot => ({
  ...{ x, y, z },
  yaw: Math.atan2(x, z),
});

/**
 * La salle d'entraînement. Le rendu en tire ses maillages et les collisions lisent les
 * mêmes blocs : ce qu'on voit est ce qu'on touche.
 */
export const ROOM: Room = {
  id: "hall",
  spawn: { x: 0, y: 0, z: 7.5, yaw: 0 },
  spawns: [
    facing(0, 0, 7.5),
    facing(-9.5, 1.2, -7),
    facing(10, 1.8, -7),
    facing(0, 0, -7.5),
    facing(10.5, 0, 7.5),
    facing(-10.8, 0, 7.5),
    facing(-10.8, 0, -1),
    facing(7, 0, -1.5),
  ],
  pickups: [
    // Au milieu, à découvert, et en haut des caisses pour qui sait sauter
    { x: 0, y: 0, z: -2, gives: PAIR },
    { x: -8.8, y: 2, z: 3, gives: PAIR },
    // En haut de la rampe : de là, l'arc voit toute la salle
    { x: 9.5, y: 1.8, z: -5.5, gives: BOW },
    // Derrière la caisse du départ, à droite : le plus facile à prendre
    { x: 8.6, y: 0, z: 4.6, gives: SLING },
  ],
  targets: [
    // Au fond, sur un rail
    { x: -1.5, y: 0, z: -7.6, yaw: 0, slide: { x: 3.2, z: 0, period: 6 } },
    { x: -10.4, y: 1.2, z: -7.4, yaw: 0.7 },
    { x: 8.6, y: 1.8, z: -7.8, yaw: -0.35 },
    { x: 11, y: 0, z: 3, yaw: -Math.PI / 2 },
    {
      ...{ x: -11, y: 0, z: -0.5, yaw: Math.PI / 2 },
      slide: { x: 0, z: 2, period: 4.5 },
    },
  ],
  blocks: [
    box("floor", [-12, -0.5, -9], [12, 0, 9]),
    box("wall", [-12.5, 0, -9.5], [12.5, 4, -9]),
    box("wall", [-12.5, 0, 9], [12.5, 4, 9.5]),
    box("wall", [-12.5, 0, -9], [-12, 4, 9]),
    box("wall", [12, 0, -9], [12.5, 4, 9]),
    // La porte devant le départ
    box("wall", [-3, 0, 4], [-1.2, 3.2, 4.6]),
    box("wall", [1.2, 0, 4], [3, 3.2, 4.6]),
    box("wall", [-1.2, 2.4, 4], [1.2, 3.2, 4.6]),
    // Une plateforme et sa rampe
    box("wall", [7, 0, -9], [12, 1.8, -4]),
    box("floor", [9, 0, -4], [11.5, 1.8, 0.5], "z-"),
    // Une plateforme et son escalier
    box("wall", [-12, 0, -9], [-8, 1.2, -5]),
    box("floor", [-8, 0, -8], [-7.4, 0.9, -6]),
    box("floor", [-7.4, 0, -8], [-6.8, 0.6, -6]),
    box("floor", [-6.8, 0, -8], [-6.2, 0.3, -6]),
    // Deux piliers
    box("wall", [-5, 0, -2], [-4, 4, -1]),
    box("wall", [4.6, 0, -6], [5.6, 4, -5]),
    // Des caisses : 1,2 m se grimpe d'un saut, la pile en deux
    box("crate", [2.6, 0, -1.2], [3.8, 1.2, 0]),
    box("crate", [-9.4, 0, 2.4], [-8.2, 1.2, 3.6]),
    box("crate", [-8.2, 0, 2.4], [-7, 1.2, 3.6]),
    box("crate", [-9.2, 1.2, 2.6], [-8.4, 2, 3.4]),
    box("crate", [6.4, 0, 5.4], [7.6, 1.2, 6.6]),
  ],
};
