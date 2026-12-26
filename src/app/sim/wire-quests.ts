import { type QuestEvent, QUEST } from "./quests";
import type { WireEvent } from "./wire";
import type { World } from "./world";

/**
 * Les nouvelles du sablier, des zones et du virus (wire.ts). Elles ne font qu'annoncer :
 * qui tient quoi est dans l'état de la partie (wire-modes.ts), qui arrive souvent avant.
 */
const NEWS = new Set<unknown>(["take", "lose", "home", "claim", "infect"]);

export const isQuestNews = (type: unknown): boolean => NEWS.has(type);

export function packQuest(event: QuestEvent): WireEvent {
  switch (event.type) {
    case "take":
    case "lose":
      return [event.type, event.who.id];
    case "home":
      return ["home"];
    case "claim":
      return ["claim", event.at, event.camp];
    case "infect":
      return ["infect", event.who.id, event.by.id];
  }
}

/** Nul si c'est abîmé, ou d'un autre mode */
export function applyQuest(world: World, wire: WireEvent): QuestEvent | null {
  const { sand, areas, fighters, rules } = world;
  const [type, a, b] = wire;
  if (type === "home") {
    return sand && { type };
  }
  if (type === "claim") {
    const good = typeof a === "number" && areas[a] && (b === 0 || b === 1);
    return good ? { type, at: a, camp: b } : null;
  }
  const who = typeof a === "number" ? fighters[a] : undefined;
  if (!who) {
    return null;
  }
  if (type === "infect") {
    const by = typeof b === "number" ? fighters[b] : undefined;
    if (!by || rules.mode !== "virus") {
      return null;
    }
    who.safe = QUEST.brood;
    return { type, who, by };
  }
  return sand && (type === "take" || type === "lose") ? { type, who } : null;
}
