import type { Fighter } from "../sim/fighter";
import { camsOf, screenOf } from "../sim/screens";
import type { World } from "../sim/world";
import type { CameraLook } from "./hud-state";

/** La caméra par laquelle il regarde, parmi celles qui marchent encore ; nul : aucune */
export function cameraLook(
  world: Pick<World, "works">,
  who: Fighter,
): CameraLook | null {
  const screen = screenOf(world, who);
  if (!screen) {
    return null;
  }
  const works = world.works!;
  const cams = camsOf(works, screen).filter(
    (cam) => works.cameras[cam]!.left === 0,
  );
  // (cassée à l'instant : la suivante arrive au prochain pas)
  return {
    at: Math.max(1, cams.indexOf(screen.cam) + 1),
    of: Math.max(1, cams.length),
  };
}
