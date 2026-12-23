import { CASTLE } from "./castle";
import type { MapId } from "./maps";
import type { Room } from "./room";
import { TOWN } from "./town";

export const ARENAS: Record<MapId, Room> = { town: TOWN, castle: CASTLE };
