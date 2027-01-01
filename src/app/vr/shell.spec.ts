import { MemoryShelf } from "../game/map-shelf";
import type { CreatedRenderer } from "../render/renderer-factory";
import { Shell, type ShellParts } from "./shell";

/** Comme le navigateur du Quest : tant que rien n'est branché pour dessiner, aucune réponse */
class Session extends EventTarget {
  readonly supportedFrameRates = new Float32Array([72, 80, 90, 120]);
  readonly inputSources = [];
  frameRate = 90;
  drawn = false;
  asked: number | null = null;

  updateTargetFrameRate(rate: number): Promise<void> {
    this.asked = this.drawn ? rate : null;
    return new Promise(() => undefined);
  }

  end(): Promise<void> {
    this.dispatchEvent(new Event("end"));
    return Promise.resolve();
  }
}

describe("l'entrée dans le casque", () => {
  it("branche le rendu avant de demander la fréquence, et ressort", async () => {
    const session = new Session();
    const xr = {
      enabled: false,
      setSession: () => {
        session.drawn = true;
        return Promise.resolve();
      },
      getReferenceSpace: () => null,
    };
    const music = vi.fn();
    const shell = new Shell(
      { renderer: { xr }, api: "webgl2" } as unknown as CreatedRenderer,
      {
        ...{ music, cue: () => undefined, report: () => undefined },
        shelf: new MemoryShelf(),
        online: { lobby: () => ({ step: "idle", trouble: null }) },
      } as unknown as ShellParts,
    );
    const done = shell.enter(session as unknown as XRSession, null);
    await vi.waitFor(() => expect(session.asked).toBe(72));
    expect(music).toHaveBeenLastCalledWith(true);
    await session.end();
    await done;
    expect(xr.enabled).toBe(false);
    expect(music).toHaveBeenLastCalledWith(false);
  });
});
