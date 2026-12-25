import type { EscortEvent } from "../sim/escort";
import type { World } from "../sim/world";
import { vigour } from "./colossus-tale";
import { clock } from "./hud-state";

/** Le rôle de mon camp, et de quoi l'accomplir */
export function escortQuest({ escort, me }: World): string {
  const { half, phase, wait, camp, vips, held } = escort!;
  const vip = vips[camp];
  const ours = camp === me.camp;
  if (phase === "rest") {
    return "On échange les rôles";
  }
  if (phase === "ready") {
    const what =
      vip === me
        ? "on vous protège"
        : `${ours ? "protégez" : "éliminez"} ${vip.name}`;
    return `Manche ${half + 1} dans ${Math.max(1, Math.ceil(wait))} s : ${what}`;
  }
  const beat =
    half === 1
      ? `À battre ${clock(Math.floor(held[camp === 0 ? 1 : 0]))} · `
      : "";
  if (vip === me) {
    return `${beat}Vous êtes le protégé : tenez bon !`;
  }
  // (par pas de 5 : la phrase ne tremble pas à chaque balle)
  const left = Math.ceil(vigour(vip) / 5) * 5;
  return `${beat}${ours ? "Protégez" : "Éliminez"} ${vip.name} · ${left} %`;
}

/** L'annonce d'un moment de la partie ; `good` : pour mon camp */
export function escortNews(
  { step, who }: EscortEvent,
  { escort, me }: World,
): { text: string; good: boolean } {
  const ours = who.camp === me.camp;
  const mine = who === me;
  switch (step) {
    case "ready":
      return {
        text: `Seconde manche : à vous ${ours ? "de protéger" : "d'attaquer"}`,
        good: true,
      };
    case "go":
      return {
        good: true,
        text: mine
          ? "Restez en vie !"
          : `${ours ? "Protégez" : "Éliminez"} ${who.name} !`,
      };
    case "fell": {
      const time = clock(Math.floor(escort!.held[who.camp!]));
      return {
        good: !ours,
        text: mine
          ? `Vous avez tenu ${time}`
          : `${who.name} n'a tenu que ${time}`,
      };
    }
    case "held":
      return {
        text: mine ? "Vous avez tenu !" : `${who.name} a tenu !`,
        good: ours,
      };
  }
}
