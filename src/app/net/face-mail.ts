import type { Link } from "./link";

export interface Face {
  readonly id: string;
  readonly portrait: string;
}

/**
 * Les portraits envoyés à un joueur : bien plus lourds que le reste, ils partent à
 * part, une seule fois tant qu'ils ne changent pas
 */
export class FaceMail {
  private readonly sent = new Map<string, string>();

  constructor(private readonly link: Pick<Link, "send">) {}

  send(faces: readonly Face[]): void {
    for (const { id, portrait } of faces) {
      if (portrait && this.sent.get(id) !== portrait) {
        this.sent.set(id, portrait);
        this.link.send(true, ["face", id, portrait]);
      }
    }
  }
}
