import { type LinkInfo, WireLink } from "./link";

const PATIENCE = 20000;

type Letter = {
  readonly description?: RTCSessionDescriptionInit;
  readonly candidate?: RTCIceCandidateInit;
};

/** Une connexion WebRTC : une voie sûre et ordonnée, une voie rapide */
export class RtcLink extends WireLink {
  private readonly pc: RTCPeerConnection;
  private readonly sure: RTCDataChannel;
  private readonly fast: RTCDataChannel;
  /** Les lettres reçues se traitent une par une, dans l'ordre */
  private work: Promise<void> = Promise.resolve();

  /** `call` : c'est nous qui appelons ; l'autre répond */
  constructor(
    servers: RTCIceServer[],
    private readonly call: boolean,
    private readonly tell: (letter: Letter) => void,
  ) {
    super();
    this.pc = new RTCPeerConnection({ iceServers: servers });
    // (mêmes numéros des deux côtés : pas besoin de les annoncer)
    this.sure = this.pc.createDataChannel("sure", { negotiated: true, id: 0 });
    this.fast = this.pc.createDataChannel("fast", {
      ...{ negotiated: true, id: 1, ordered: false, maxRetransmits: 0 },
    });
    this.sure.onmessage = this.fast.onmessage = ({ data }) =>
      this.receive(data);
    this.sure.onclose = () => this.end();
    this.pc.onicecandidate = ({ candidate }) => {
      if (candidate) {
        tell({ candidate: candidate.toJSON() });
      }
    };
    this.pc.onconnectionstatechange = () => {
      if (this.pc.connectionState === "failed") {
        this.close();
      }
    };
    if (call) {
      this.queue(() => this.describe());
    }
  }

  /** Résolue quand les deux voies sont ouvertes */
  ready(): Promise<void> {
    const open = (channel: RTCDataChannel) =>
      new Promise<void>((resolve) => {
        if (channel.readyState === "open") {
          resolve();
        } else {
          channel.addEventListener("open", () => resolve(), { once: true });
        }
      });
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.close();
        reject(new Error("Connexion impossible"));
      }, PATIENCE);
      void Promise.all([open(this.sure), open(this.fast)]).then(() => {
        clearTimeout(timer);
        resolve();
      });
    });
  }

  /** Une lettre de l'autre, passée par le salon */
  take(value: unknown): void {
    const { description, candidate } = (value ?? {}) as Letter;
    this.queue(async () => {
      if (description) {
        await this.pc.setRemoteDescription(description);
        if (!this.call) {
          await this.describe();
        }
      } else if (candidate) {
        await this.pc.addIceCandidate(candidate);
      }
    });
  }

  async info(): Promise<LinkInfo> {
    const stats = await this.pc.getStats();
    const all = new Map<string, Record<string, unknown>>();
    stats.forEach((report: { id: string }) =>
      all.set(report.id, report as unknown as Record<string, unknown>),
    );
    const list = [...all.values()];
    const used = list.find(({ type }) => type === "transport");
    const pair = all.get(String(used?.["selectedCandidatePairId"]));
    const ends = [pair?.["localCandidateId"], pair?.["remoteCandidateId"]];
    const trip = pair?.["currentRoundTripTime"];
    return {
      ping: typeof trip === "number" ? Math.round(trip * 1000) : null,
      relay: ends.some(
        (id) => all.get(String(id))?.["candidateType"] === "relay",
      ),
    };
  }

  protected post(sure: boolean, text: string): void {
    const channel = sure ? this.sure : this.fast;
    // (voie rapide encombrée : le prochain état dira mieux)
    if (channel.readyState === "open" && (sure || !channel.bufferedAmount)) {
      channel.send(text);
    }
  }

  protected shut(): void {
    this.pc.close();
  }

  private async describe(): Promise<void> {
    await this.pc.setLocalDescription();
    const { localDescription } = this.pc;
    if (localDescription) {
      this.tell({ description: localDescription.toJSON() });
    }
  }

  private queue(job: () => Promise<void>): void {
    this.work = this.work.then(job).catch((error: unknown) => {
      if (!this.closed) {
        console.warn(error);
      }
    });
  }
}
