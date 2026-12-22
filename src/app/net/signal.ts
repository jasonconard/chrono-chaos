import { ROOMS_URL } from "./config";

export type RoomError = "taken" | "full" | "nobody" | "network";

/** Codes de fermeture de tools/worker/worker.js */
const REASONS: Record<number, RoomError> = {
  4001: "taken",
  4003: "full",
  4004: "nobody",
};

export class RoomRefused extends Error {
  constructor(readonly reason: RoomError) {
    super(reason);
  }
}

interface Letter {
  readonly open?: boolean;
  readonly join?: string;
  readonly leave?: string;
  readonly from?: string;
  readonly data?: unknown;
}

/** Le salon : il présente les joueurs, puis ne sert plus */
export class Room {
  onJoin: (id: string) => void = () => undefined;
  /** `from` : vide quand c'est l'hôte qui parle */
  onData: (from: string, data: unknown) => void = () => undefined;
  onClose: () => void = () => undefined;

  private constructor(private readonly socket: WebSocket) {}

  /** Réessaie si le réseau a flanché ; un refus, lui, est définitif */
  static async open(
    code: string,
    role: "hote" | "invite",
    tries = 3,
  ): Promise<Room> {
    try {
      return await Room.enter(code, role);
    } catch (error) {
      const again = error instanceof RoomRefused && error.reason === "network";
      if (!again || tries <= 1) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, 600));
      return Room.open(code, role, tries - 1);
    }
  }

  private static enter(code: string, role: string): Promise<Room> {
    return new Promise((resolve, reject) => {
      const socket = new WebSocket(`${ROOMS_URL}/salon/${code}?role=${role}`);
      const room = new Room(socket);
      let ready = false;
      const timer = setTimeout(() => socket.close(), 8000);
      socket.onmessage = ({ data }) => {
        const letter = JSON.parse(String(data)) as Letter;
        if (letter.open) {
          ready = true;
          clearTimeout(timer);
          resolve(room);
        } else if (letter.join) {
          room.onJoin(letter.join);
        } else if (!letter.leave) {
          // (un invité relié en direct quitte le salon : rien à faire)
          room.onData(letter.from ?? "", letter.data);
        }
      };
      socket.onclose = ({ code: why }) => {
        clearTimeout(timer);
        if (ready) {
          room.onClose();
        } else {
          reject(new RoomRefused(REASONS[why] ?? "network"));
        }
      };
    });
  }

  send(data: unknown, to?: string): void {
    if (this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify({ to, data }));
    }
  }

  close(): void {
    this.onClose = () => undefined;
    this.socket.close();
  }
}
