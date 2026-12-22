import { ICE_URL } from "./config";

/** Sans réponse du Worker : la connexion directe seulement */
const DIRECT: RTCIceServer[] = [{ urls: "stun:stun.cloudflare.com:3478" }];

/** Les serveurs qui aident deux joueurs à se joindre */
export async function iceServers(
  ask: typeof fetch = (url, init) => fetch(url, init),
): Promise<RTCIceServer[]> {
  try {
    const answer = await ask(ICE_URL, {
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    const body = (await answer.json()) as { iceServers?: unknown };
    const list = body.iceServers;
    if (answer.ok && Array.isArray(list) && list.length > 0) {
      return list as RTCIceServer[];
    }
  } catch {
    // (hors ligne ou refusé)
  }
  console.warn("Relais indisponible : connexion directe seulement");
  return DIRECT;
}
