import {
  BoxGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  Vector3,
  type WebGPURenderer,
} from "three/webgpu";
import type { PadLike } from "../input/gamepad";
import { headingOf } from "./footing";
import { type Palm, createPalm } from "./wielder";

/** Une manette, très simple : une poignée et un anneau */
function handle(): Group {
  const root = new Group();
  const dark = new MeshBasicMaterial({ color: 0x3a3340 });
  const light = new MeshBasicMaterial({ color: 0xffc94d });
  const grip = new Mesh(new BoxGeometry(0.032, 0.036, 0.11), dark);
  const top = new Mesh(new BoxGeometry(0.046, 0.022, 0.05), light);
  top.position.set(0, 0.018, -0.06);
  root.add(grip, top);
  root.visible = false;
  return root;
}

interface Shaking {
  readonly hapticActuators?: readonly {
    pulse?(force: number, time: number): Promise<unknown>;
  }[];
}

/** Fait trembler une manette : force (0 à 1), durée (ms) */
export function shake(
  pad: PadLike | null,
  { force, time }: { readonly force: number; readonly time: number },
): void {
  const { hapticActuators } = (pad ?? {}) as Shaking;
  void hapticActuators?.[0]?.pulse?.(force, time).catch(() => undefined);
}

/**
 * Celui qui porte le casque : sa tête et ses mains dans sa pièce, lues une fois par image.
 * Il passe des menus à une partie sans rien changer.
 */
export class Wearer {
  /** À accrocher au support de la scène où il se trouve */
  readonly hands = { left: handle(), right: handle() };
  readonly palms: { readonly left: Palm; readonly right: Palm } = {
    left: createPalm(),
    right: createPalm(),
  };
  readonly held: { left: PadLike | null; right: PadLike | null } = {
    ...{ left: null, right: null },
  };
  readonly head = new Vector3(0, 1.6, 0);
  readonly gaze = new Vector3(0, 0, -1);
  yaw = 0;
  pitch = 0;
  /** Le casque ne sait pas où est sa tête, ou n'est plus dessus */
  away = true;
  /** Le casque voit la main gauche */
  tracked = false;

  constructor(readonly session: XRSession) {}

  /** Le menu du Quest est ouvert, ou le casque est posé */
  get still(): boolean {
    return this.session.visibilityState !== "visible" || this.away;
  }

  /** À chaque image, avant tout le reste */
  read({ xr }: WebGPURenderer): void {
    const { held, head, gaze } = this;
    held.left = held.right = null;
    for (const { handedness, gamepad } of this.session.inputSources) {
      if (gamepad && handedness !== "none") {
        held[handedness] = gamepad;
      }
    }
    const frame = xr.getFrame() as XRFrame | null;
    const space = xr.getReferenceSpace() as XRReferenceSpace | null;
    const pose = (space && frame?.getViewerPose(space)) ?? null;
    this.away = pose === null;
    if (!pose) {
      return;
    }
    const { position, orientation } = pose.transform;
    const { yaw, pitch } = headingOf(orientation);
    Object.assign(this, { yaw, pitch });
    head.set(position.x, position.y, position.z);
    gaze.set(
      ...([-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch)] as const),
      -Math.cos(yaw) * Math.cos(pitch),
    );
    this.grip(frame!, space!);
  }

  private grip(frame: XRFrame, space: XRReferenceSpace): void {
    const { hands, palms } = this;
    hands.left.visible = hands.right.visible = false;
    this.tracked = false;
    for (const source of this.session.inputSources) {
      const { handedness, gripSpace, targetRaySpace } = source;
      const pose = gripSpace && frame.getPose(gripSpace, space);
      if (!pose || handedness === "none") {
        continue;
      }
      const { position: p, orientation: q } = pose.transform;
      const hand = hands[handedness];
      hand.position.set(p.x, p.y, p.z);
      hand.quaternion.set(q.x, q.y, q.z, q.w);
      hand.visible = true;
      this.tracked ||= handedness === "left";
      const way = frame.getPose(targetRaySpace, space)?.transform.orientation;
      const { x, y, z, w } = way ?? q;
      // (la poignée dans la paume, le canon là où la manette pointe)
      const palm = palms[handedness];
      palm.at.copy(hand.position);
      palm.grip.copy(hand.quaternion);
      palm.ray.set(x, y, z, w);
    }
  }
}
