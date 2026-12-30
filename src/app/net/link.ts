export interface LinkInfo {
  /** Aller-retour (ms), s'il est connu */
  readonly ping: number | null;
  /** Par le relais TURN plutôt qu'en direct */
  readonly relay: boolean;
}

/**
 * Une liaison avec un autre joueur, quel que soit ce qui la porte. Ce qui arrive sans que personne n'écoute est gardé, pour
 * passer du salon à la partie sans rien perdre.
 */
export abstract class Link {
  private waiting: unknown[] = [];
  private onMessage: ((message: readonly unknown[]) => void) | null = null;
  private onClose: (() => void) | null = null;
  private ended = false;

  get closed(): boolean {
    return this.ended;
  }

  listen(
    onMessage: ((message: readonly unknown[]) => void) | null,
    onClose: (() => void) | null = null,
  ): void {
    this.onMessage = onMessage;
    this.onClose = onClose;
    if (onMessage) {
      const late = this.waiting;
      this.waiting = [];
      late.forEach((message) => onMessage(message as readonly unknown[]));
    }
    if (this.ended) {
      onClose?.();
    }
  }

  /** `sure` : dans l'ordre et sans perte ; sinon au plus vite, tant pis si perdu */
  abstract send(sure: boolean, message: readonly unknown[]): void;

  close(): void {
    if (!this.ended) {
      this.shut();
      this.end();
    }
  }

  abstract info(): Promise<LinkInfo>;
  protected abstract shut(): void;

  protected hear(message: readonly unknown[]): void {
    if (this.ended) {
      return;
    }
    if (this.onMessage) {
      this.onMessage(message);
    } else {
      this.waiting.push(message);
    }
  }

  protected end(): void {
    if (!this.ended) {
      this.ended = true;
      this.onClose?.();
    }
  }
}

/** Une liaison qui transporte du texte : WebRTC, ou la mémoire dans les tests */
export abstract class WireLink extends Link {
  send(sure: boolean, message: readonly unknown[]): void {
    if (!this.closed) {
      this.post(sure, JSON.stringify(message));
    }
  }

  protected abstract post(sure: boolean, text: string): void;

  protected receive(text: unknown): void {
    let message: unknown = null;
    try {
      message = typeof text === "string" ? JSON.parse(text) : null;
    } catch {
      // (abîmé : ignoré)
    }
    if (Array.isArray(message)) {
      this.hear(message);
    }
  }
}
