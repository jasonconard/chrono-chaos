import { WebGPURenderer } from "three/webgpu";

export type RenderApi = "webgpu" | "webgl2";

export interface CreatedRenderer {
  renderer: WebGPURenderer;
  api: RenderApi;
}

/** Remplacé dans les tests */
export type MakeRenderer = (
  canvas: HTMLCanvasElement,
  forceWebGL: boolean,
) => WebGPURenderer;

const make: MakeRenderer = (canvas, forceWebGL) =>
  new WebGPURenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
    forceWebGL,
  });

/**
 * Le moteur de rendu : WebGPU, et WebGL 2 seulement là où WebGPU manque ou ne
 * démarre pas (même moteur three, mêmes matériaux).
 */
export async function createRenderer(
  canvas: HTMLCanvasElement,
  forceWebGL = false,
  create = make,
): Promise<CreatedRenderer> {
  const start = async (webgl: boolean): Promise<CreatedRenderer> => {
    const renderer = create(canvas, webgl);
    try {
      await renderer.init();
    } catch (error) {
      renderer.dispose();
      throw error;
    }
    // (three bascule parfois seul sur WebGL 2 : on lit ce qui a vraiment démarré)
    const backend = renderer.backend as { isWebGPUBackend?: boolean };
    return { renderer, api: backend.isWebGPUBackend ? "webgpu" : "webgl2" };
  };
  if (forceWebGL) {
    return start(true);
  }
  try {
    return await start(false);
  } catch (error) {
    console.warn("WebGPU n'a pas démarré, passage en WebGL 2", error);
    return start(true);
  }
}
