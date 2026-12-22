import { Room } from "./signal";

/** Un faux WebSocket : chaque connexion suit le prochain sort de la liste */
const fates: (number | "open")[] = [];
let opened = 0;
class FakeSocket {
  static readonly OPEN = 1;
  readyState = 1;
  onmessage: ((event: { data: string }) => void) | null = null;
  onclose: ((event: { code: number }) => void) | null = null;
  constructor() {
    opened++;
    const fate = fates.shift() ?? 1006;
    queueMicrotask(() =>
      fate === "open"
        ? this.onmessage?.({ data: '{"open":true}' })
        : this.onclose?.({ code: fate }),
    );
  }
  close(): void {
    this.onclose?.({ code: 1000 });
  }
}

describe("salon", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("WebSocket", FakeSocket);
    opened = 0;
    fates.length = 0;
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("réessaie quand le réseau flanche", async () => {
    fates.push(1006, "open");
    const room = Room.open("ABCDE", "invite");
    await vi.advanceTimersByTimeAsync(700);
    expect(await room).toBeInstanceOf(Room);
    expect(opened).toBe(2);
  });

  it("n'insiste pas quand le code n'existe pas", async () => {
    fates.push(4004);
    await expect(Room.open("ABCDE", "invite")).rejects.toMatchObject({
      reason: "nobody",
    });
    expect(opened).toBe(1);
  });

  it("finit par abandonner", async () => {
    const room = Room.open("ABCDE", "invite");
    const end = expect(room).rejects.toMatchObject({ reason: "network" });
    await vi.advanceTimersByTimeAsync(3000);
    await end;
    expect(opened).toBe(3);
  });
});
