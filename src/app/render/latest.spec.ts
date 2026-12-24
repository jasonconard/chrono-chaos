import { describe, expect, it } from "vitest";
import { Latest } from "./latest";

/** Un travail qu'on termine à la main */
function job(log: string[], name: string) {
  let end = (): void => undefined;
  let fail = (): void => undefined;
  const done = new Promise<void>((resolve, reject) => {
    end = resolve;
    fail = () => reject(new Error(name));
  });
  const run = () => {
    log.push(name);
    return done;
  };
  return { run, end: () => end(), fail: () => fail() };
}

describe("ne garder que la dernière demande", () => {
  it("saute celles du milieu", async () => {
    const log: string[] = [];
    const latest = new Latest();
    const [a, b, c] = [job(log, "a"), job(log, "b"), job(log, "c")];
    const first = latest.run(a.run);
    const second = latest.run(b.run);
    const third = latest.run(c.run);
    expect(log).toEqual(["a"]);
    a.end();
    c.end();
    expect(await Promise.all([first, second, third])).toEqual([
      ...[false, false, true],
    ]);
    expect(log).toEqual(["a", "c"]);
  });

  it("oublie l'échec d'une demande dépassée", async () => {
    const latest = new Latest();
    const [a, b] = [job([], "a"), job([], "b")];
    const first = latest.run(a.run);
    const second = latest.run(b.run);
    a.fail();
    b.end();
    expect(await first).toBe(false);
    expect(await second).toBe(true);
  });

  it("annonce l'échec de la dernière, puis repart", async () => {
    const latest = new Latest();
    const a = job([], "a");
    const first = latest.run(a.run);
    a.fail();
    await expect(first).rejects.toThrow("a");
    expect(await latest.run(() => Promise.resolve())).toBe(true);
  });
});
