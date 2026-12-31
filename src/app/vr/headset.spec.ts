import { Object3D, PerspectiveCamera, Scene } from "three/webgpu";
import { Headset, type HeadsetParts } from "./headset";
import { loadPrefs } from "./prefs";

/** Comme le navigateur du Quest : tant que rien n'est branché pour dessiner, aucune réponse */
class Session extends EventTarget {
  readonly supportedFrameRates = new Float32Array([72, 80, 90, 120]);
  readonly inputSources = [];
  frameRate = 90;
  drawn = false;
  asked: number | null = null;

  updateTargetFrameRate(rate: number): Promise<void> {
    this.asked = rate;
    return this.drawn ? Promise.resolve() : new Promise(() => undefined);
  }
}

describe("l'entrée dans le casque", () => {
  it("n'attend pas la fréquence d'images pour brancher le rendu", async () => {
    const session = new Session();
    const xr = {
      enabled: false,
      setSession: () => {
        session.drawn = true;
        return Promise.resolve();
      },
      getReferenceSpace: () => null,
    };
    const stage = { scene: new Scene(), camera: new PerspectiveCamera() };
    const parts = {
      ...{ renderer: { xr }, stage, armed: false },
      hands: { root: new Object3D(), loosen: () => undefined },
      ...{ world: {}, player: {}, map: "x", onEnd: () => undefined },
      news: () => ({ hurt: null, ranks: null }),
    } as unknown as HeadsetParts;
    const opened = Headset.open(
      session as unknown as XRSession,
      loadPrefs(),
      parts,
    );
    const late = new Promise((done) => setTimeout(() => done("bloqué"), 200));
    expect(await Promise.race([opened, late])).toBeInstanceOf(Headset);
    expect(session.asked).toBe(72);
  });
});
