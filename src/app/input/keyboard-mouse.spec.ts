import { emptyActions } from "./actions";
import { KeyboardMouseSource } from "./keyboard-mouse";

describe("KeyboardMouseSource", () => {
  let surface: HTMLElement;
  let source: KeyboardMouseSource;
  let locked: Element | null;
  const key = (type: "keydown" | "keyup", code: string, repeat = false) => {
    const event = new KeyboardEvent(type, { code, repeat, cancelable: true });
    window.dispatchEvent(event);
    return event;
  };
  const mouse = (type: string, init: MouseEventInit = {}) =>
    surface.dispatchEvent(new MouseEvent(type, { bubbles: true, ...init }));
  const read = () => {
    const out = emptyActions();
    const active = source.poll(0.01, out);
    return { ...out, active };
  };

  beforeEach(() => {
    locked = null;
    Object.defineProperty(document, "pointerLockElement", {
      configurable: true,
      get: () => locked,
    });
    surface = document.body.appendChild(document.createElement("div"));
    source = new KeyboardMouseSource(surface, () => undefined);
    source.enable(true);
  });
  afterEach(() => {
    locked = null;
    source.dispose();
    surface.remove();
  });

  it("s'accroupit tant que C ou Maj est tenu", () => {
    key("keydown", "KeyC");
    expect([read().crouch, read().crouch]).toEqual([true, true]);
    key("keyup", "KeyC");
    expect(read().crouch).toBe(false);
  });

  it("se couvre tant que E ou le clic droit est tenu", () => {
    key("keydown", "KeyE");
    expect([read().cover, read().cover]).toEqual([true, true]);
    key("keyup", "KeyE");
    expect(read().cover).toBe(false);
    locked = surface;
    mouse("mousedown", { button: 2 });
    expect(read()).toMatchObject({ cover: true, fire: false });
    mouse("mouseup", { button: 2 });
    expect(read().cover).toBe(false);
  });

  it("avance avec la touche physique W (Z en AZERTY) et la flèche", () => {
    key("keydown", "KeyW");
    expect(read().moveY).toBe(1);
    key("keyup", "KeyW");
    expect(read().moveY).toBe(0);
    key("keydown", "ArrowUp");
    expect(read().moveY).toBe(1);
  });

  it("ne prend pas Ctrl + Z pour un pas en avant", () => {
    for (const held of [{ ctrlKey: true }, { metaKey: true }]) {
      const event = new KeyboardEvent("keydown", {
        ...{ code: "KeyW", key: "z", cancelable: true, ...held },
      });
      window.dispatchEvent(event);
      expect(read().moveY).toBe(0);
      // (et le navigateur n'en fait rien non plus)
      expect(event.defaultPrevented).toBe(true);
    }
  });

  it("annule deux directions opposées", () => {
    key("keydown", "KeyA");
    key("keydown", "KeyD");
    expect(read().moveX).toBe(0);
  });

  it("saute une fois par appui, même relâché avant la lecture", () => {
    key("keydown", "Space");
    key("keyup", "Space");
    expect(read().jump).toBe(true);
    key("keydown", "Space", true);
    expect(read().jump).toBe(false);
  });

  it("ne vise et ne tire que si la souris est capturée", () => {
    mouse("mousedown", { button: 0 });
    window.dispatchEvent(new MouseEvent("mousemove"));
    expect(read()).toMatchObject({ fire: false, yaw: 0 });
    locked = surface;
    mouse("mousedown", { button: 0 });
    const move = new MouseEvent("mousemove");
    Object.defineProperties(move, {
      movementX: { value: 100 },
      movementY: { value: -50 },
    });
    document.dispatchEvent(move);
    const out = read();
    expect(out.fire).toBe(true);
    expect(out.yaw).toBeLessThan(0);
    expect(out.pitch).toBeGreaterThan(0);
    expect(read().yaw).toBe(0);
  });

  it("ne prend pas un toucher pour un clic de souris", () => {
    const press = (pointerType: string) => {
      const event = new Event("pointerdown", { bubbles: true });
      surface.dispatchEvent(Object.assign(event, { pointerType }));
      mouse("mousedown", { button: 0 });
    };
    // (Safari fait suivre un toucher d'un faux clic)
    press("touch");
    expect(read().active).toBe(false);
    press("mouse");
    expect(read().active).toBe(true);
  });

  it("recharge avec R", () => {
    key("keydown", "KeyR");
    expect(read().reload).toBe(true);
    expect(read().reload).toBe(false);
  });

  it("ouvre une porte avec F", () => {
    key("keydown", "KeyF");
    expect([read().use, read().use]).toEqual([true, false]);
  });

  it("change d'arme à la touche, ou d'un cran de molette", () => {
    key("keydown", "KeyQ");
    expect([read().switchWeapon, read().switchWeapon]).toEqual([true, false]);
    const wheel = (at: number) => {
      const event = new WheelEvent("wheel", { deltaY: 40, cancelable: true });
      Object.defineProperty(event, "timeStamp", { value: at });
      surface.dispatchEvent(event);
    };
    wheel(1000);
    expect(read().switchWeapon).toBe(false);
    locked = surface;
    // (un pavé tactile envoie une rafale pour un seul geste)
    wheel(2000);
    expect(read().switchWeapon).toBe(true);
    wheel(2050);
    wheel(2100);
    expect(read().switchWeapon).toBe(false);
    wheel(2600);
    expect(read().switchWeapon).toBe(true);
  });

  it("lâche tout quand la fenêtre perd le focus", () => {
    key("keydown", "KeyW");
    window.dispatchEvent(new Event("blur"));
    expect(read().moveY).toBe(0);
  });

  it("laisse les touches au menu quand il est désactivé", () => {
    expect(key("keydown", "Space").defaultPrevented).toBe(true);
    source.enable(false);
    expect(key("keydown", "Space").defaultPrevented).toBe(false);
  });

  it("X fait marcher, puis recourir", () => {
    key("keydown", "KeyW");
    expect(read().moveY).toBe(1);
    key("keydown", "KeyX");
    key("keyup", "KeyX");
    expect(read().moveY).toBe(0.5);
    expect(source.walking).toBe(true);
    key("keydown", "KeyX");
    // (la touche tenue se répète : elle ne compte qu'une fois)
    key("keydown", "KeyX", true);
    expect(read().moveY).toBe(1);
  });
});
