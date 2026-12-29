import { ALLEY } from "./alley";
import { CASTLE } from "./castle";
import { MANOR } from "./manor";
import { KARAOKE } from "./karaoke";
import type { MapId } from "./maps";
import { PLANET } from "./planet";
import type { Room } from "./room";
import { TOWER } from "./tower";
import { TOWN } from "./town";

export const ARENAS: Record<MapId, Room> = {
  ...{ town: TOWN, castle: CASTLE, tower: TOWER, alley: ALLEY },
  ...{ planet: PLANET, manor: MANOR, karaoke: KARAOKE },
};
