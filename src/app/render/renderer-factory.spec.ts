import type { WebGPURenderer } from "three/webgpu";
import { MakeRenderer, createRenderer } from "./renderer-factory";

describe("createRenderer", () => {
  const canvas = {} as HTMLCanvasElement;
  const fake = (webgpu: boolean, fails = false) => ({
    init: vi.fn(async () => {
      if (fails) {
        throw new Error("pas de GPU");
      }
    }),
    dispose: vi.fn(),
    backend: { isWebGPUBackend: webgpu },
  });
  const maker = (...made: ReturnType<typeof fake>[]) =>
    vi.fn<MakeRenderer>(() => made.shift() as unknown as WebGPURenderer);

  it("choisit WebGPU", async () => {
    const create = maker(fake(true));
    expect((await createRenderer(canvas, false, create)).api).toBe("webgpu");
    expect(create).toHaveBeenCalledExactlyOnceWith(canvas, false);
  });

  it("dit WebGL 2 quand three a basculé de lui-même", async () => {
    const create = maker(fake(false));
    expect((await createRenderer(canvas, false, create)).api).toBe("webgl2");
  });

  it("recommence en WebGL 2 si WebGPU ne démarre pas", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const broken = fake(true, true);
    const create = maker(broken, fake(false));
    expect((await createRenderer(canvas, false, create)).api).toBe("webgl2");
    expect(broken.dispose).toHaveBeenCalled();
    expect(create).toHaveBeenLastCalledWith(canvas, true);
  });

  it("laisse passer l'erreur si rien ne démarre", async () => {
    await expect(
      createRenderer(canvas, true, maker(fake(false, true))),
    ).rejects.toThrow("pas de GPU");
  });
});
