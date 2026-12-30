import { Injectable } from "@angular/core";
import type { FrameStats } from "./frame-stats";
import type { Pose } from "./walker";

/** L'endroit d'une capture : de quoi y revenir et regarder la même chose */
export interface Where {
  readonly map: string;
  /** Ses pieds (m) */
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** En degrés : 0 vers les z négatifs, 90 vers les x négatifs ; vers le haut, positif */
  readonly yaw: number;
  readonly pitch: number;
  /** La direction du regard, de longueur 1 */
  readonly look: { readonly x: number; readonly y: number; readonly z: number };
}

export interface FieldNote {
  /** Une image JPEG, en adresse `data:` */
  readonly image: string;
  readonly comment: string;
  readonly where: Where;
  readonly stats: FrameStats | null;
}

/** L'adresse du serveur d'essai (tools/serve-https.mjs --retours), à côté du jeu */
const DESK = "retours";

const cents = (value: number) => Math.round(value * 100) / 100 + 0;
const degrees = (angle: number) => Math.round((angle * 180) / Math.PI) + 0;

export function whereOf(map: string, { x, y, z, yaw, pitch }: Pose): Where {
  const flat = Math.cos(pitch);
  return {
    ...{ map, x: cents(x), y: cents(y), z: cents(z) },
    ...{ yaw: ((degrees(yaw) % 360) + 360) % 360, pitch: degrees(pitch) },
    look: {
      x: cents(-Math.sin(yaw) * flat),
      y: cents(Math.sin(pitch)),
      z: cents(-Math.cos(yaw) * flat),
    },
  };
}

/** Les retours pris en balade. Seul un serveur d'essai les reçoit, jamais le site public. */
@Injectable({ providedIn: "root" })
export class FieldNotes {
  /** Quelqu'un est là pour les recevoir */
  async open(): Promise<boolean> {
    try {
      const answer = await fetch(DESK, { cache: "no-store" });
      const said =
        answer.ok && ((await answer.json()) as { retours?: unknown });
      return !!said && said.retours === true;
    } catch {
      return false;
    }
  }

  async send(note: FieldNote): Promise<boolean> {
    try {
      const answer = await fetch(DESK, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(note),
      });
      return answer.ok;
    } catch {
      return false;
    }
  }
}
