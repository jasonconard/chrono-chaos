import { InjectionToken } from "@angular/core";
import { iceServers } from "./ice";
import type { Link } from "./link";
import { RtcLink } from "./rtc-link";
import { Room } from "./signal";

/** Le salon du serveur, tenu par l'hôte ou visité par un invité */
export type Meeting = Pick<
  Room,
  "onJoin" | "onData" | "onClose" | "send" | "close"
>;

/** Une liaison qui s'ouvre, avec des lettres passées par le salon */
export interface Call extends Link {
  ready(): Promise<void>;
  take(letter: unknown): void;
}

/** De quoi relier deux appareils ; dans les tests, tout reste en mémoire */
export interface Wires {
  servers(): Promise<RTCIceServer[]>;
  meet(code: string, role: "hote" | "invite"): Promise<Meeting>;
  /** `first` : c'est nous qui appelons */
  call(
    servers: RTCIceServer[],
    first: boolean,
    tell: (letter: unknown) => void,
  ): Call;
}

export const WIRES = new InjectionToken<Wires>("Les liaisons", {
  providedIn: "root",
  factory: () => ({
    servers: () => iceServers(),
    meet: (code, role) => Room.open(code, role),
    call: (servers, first, tell) => new RtcLink(servers, first, tell),
  }),
});
