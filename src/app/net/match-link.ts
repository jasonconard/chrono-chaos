import { Link, type LinkInfo } from "./link";

/**
 * La voie d'une partie sur la liaison du groupe : ses messages portent son numéro, donc
 * ceux d'une partie finie ne se mêlent jamais à la suivante. La fermer rend la liaison
 * au groupe, sans la couper.
 */
export class MatchLink extends Link {
  constructor(
    private readonly link: Pick<Link, "send" | "info">,
    readonly no: number,
    private readonly over: () => void = () => undefined,
  ) {
    super();
  }

  send(sure: boolean, message: readonly unknown[]): void {
    if (!this.closed) {
      this.link.send(sure, ["m", this.no, message]);
    }
  }

  info(): Promise<LinkInfo> {
    return this.link.info();
  }

  /** Un message de cette partie, arrivé par la liaison du groupe */
  take(message: readonly unknown[]): void {
    this.hear(message);
  }

  /** L'autre est parti, ou une autre partie commence : rien à lui dire */
  drop(): void {
    this.end();
  }

  protected shut(): void {
    this.link.send(true, ["out", this.no]);
  }

  protected override end(): void {
    if (!this.closed) {
      super.end();
      this.over();
    }
  }
}
