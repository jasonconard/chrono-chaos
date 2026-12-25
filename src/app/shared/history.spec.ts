import {
  type History,
  MOST_STEPS,
  NOTHING,
  record,
  redo,
  settle,
  undo,
} from "./history";

describe("défaire et refaire", () => {
  it("revient en arrière d'un changement à la fois, puis repart en avant", () => {
    const two = record(record(NOTHING, "a"), "b");
    const one = undo(two, "c")!;
    expect(one.now).toBe("b");
    const none = undo(one.history, one.now)!;
    expect(none.now).toBe("a");
    expect(undo(none.history, none.now)).toBeNull();
    const again = redo(none.history, none.now)!;
    expect(again.now).toBe("b");
    expect(redo(again.history, again.now)!.now).toBe("c");
  });

  it("compte un glissement pour un seul changement", () => {
    let history: History<number> = record<number>(NOTHING, 0);
    for (const value of [1, 2, 3]) {
      history = record(history, value, "bras");
    }
    expect(undo(history, 4)!.now).toBe(1);
    // (le doigt s'est levé : le suivant compte à part, comme une autre jauge)
    history = record(settle(history), 4, "bras");
    expect(undo(history, 5)!.now).toBe(4);
    expect(undo(record(history, 5, "tete"), 6)!.now).toBe(5);
  });

  it("oublie ce qui était défait dès qu'on change autre chose", () => {
    const { history, now } = undo(record(NOTHING, "a"), "b")!;
    expect(redo(record(history, now), "c")).toBeNull();
    // (un même geste repris après avoir défait est un nouveau geste)
    const slid = undo(record(NOTHING, 1, "bras"), 2)!;
    expect(undo(record(slid.history, 1, "bras"), 3)!.now).toBe(1);
  });

  it("s'arrête à un nombre de pas", () => {
    let history: History<number> = NOTHING;
    for (let i = 0; i < MOST_STEPS + 5; i++) {
      history = record(history, i);
    }
    expect(history.past).toHaveLength(MOST_STEPS);
    expect(history.past[0]).toBe(5);
  });
});
