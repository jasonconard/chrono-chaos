import { lockZoom } from "./zoom-lock";

describe("lockZoom", () => {
  const pinch = (name: string) => {
    const event = new Event(name, { bubbles: true, cancelable: true });
    document.body.dispatchEvent(event);
    return event.defaultPrevented;
  };

  it("refuse le pincement de Safari, jusqu'à ce qu'on le rende", () => {
    const free = lockZoom();
    expect(pinch("gesturestart")).toBe(true);
    expect(pinch("gesturechange")).toBe(true);
    expect(pinch("touchmove")).toBe(false);
    free();
    expect(pinch("gesturestart")).toBe(false);
  });
});
