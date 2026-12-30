import { createRng } from "../sim/rng";
import { MatchLink } from "./match-link";
import { Airwaves, MemoryLink } from "./memory-link";

const setup = () => {
  const air = new Airwaves({ delay: 0.05, jitter: 0, loss: 0 }, createRng(2));
  const [here, there] = MemoryLink.pair(air);
  const heard: (readonly unknown[])[] = [];
  there.listen((message) => heard.push(message));
  return { air, here, heard };
};

describe("la voie d'une partie", () => {
  it("porte son numéro sur tout ce qu'elle envoie", () => {
    const { air, here, heard } = setup();
    new MatchLink(here, 4).send(true, ["shot", 1]);
    air.advance(1);
    expect(heard).toEqual([["m", 4, ["shot", 1]]]);
  });

  it("garde ce qui arrive avant que la partie n'écoute", () => {
    const link = new MatchLink(setup().here, 1);
    link.take(["ready"]);
    const got = vi.fn();
    link.listen(got);
    link.take(["p"]);
    expect(got.mock.calls).toEqual([[["ready"]], [["p"]]]);
  });

  it("se ferme en prévenant l'autre, sans couper la liaison", () => {
    const { air, here, heard } = setup();
    const [over, closed] = [vi.fn(), vi.fn()];
    const link = new MatchLink(here, 2, over);
    link.listen(() => undefined, closed);
    link.close();
    link.close();
    link.send(true, ["shot"]);
    air.advance(1);
    expect(heard).toEqual([["out", 2]]);
    expect(over).toHaveBeenCalledOnce();
    expect(closed).toHaveBeenCalledOnce();
    expect(here.closed).toBe(false);
  });

  it("s'arrête sans rien répondre quand c'est l'autre qui part", () => {
    const { air, here, heard } = setup();
    const link = new MatchLink(here, 2);
    link.drop();
    air.advance(1);
    expect(link.closed).toBe(true);
    expect(heard).toEqual([]);
  });
});
