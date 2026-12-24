import { emptyActions } from "./actions";
import { HOLD, SLIP, STICK_RADIUS, TouchSource } from "./touch";

describe("TouchSource", () => {
  let surface: HTMLElement;
  let source: TouchSource;
  let presses: string[];
  const touch = (
    type: string,
    pointerId: number,
    clientX: number,
    clientY: number,
    target: Element = surface,
    pointerType = "touch",
  ) => {
    const event = new MouseEvent(type, {
      clientX,
      clientY,
      bubbles: true,
      cancelable: true,
    });
    Object.assign(event, { pointerId, pointerType });
    target.dispatchEvent(event);
  };
  const read = (dt = 0.01) => {
    const out = emptyActions();
    source.poll(dt, out);
    return out;
  };

  beforeEach(() => {
    surface = document.body.appendChild(document.createElement("div"));
    surface.innerHTML = `<button data-touch="fire"><i></i></button><button data-touch="crouch"></button><button data-touch="cover"></button><button data-touch="jump"></button><button data-touch="reload"></button><button data-touch="swap"></button><button data-touch="use"></button><button data-touch="pause"></button>`;
    surface.getBoundingClientRect = () => new DOMRect(0, 0, 800, 400);
    presses = [];
    source = new TouchSource(surface, undefined, (role, on) =>
      presses.push(`${role} ${on ? "appuyé" : "lâché"}`),
    );
    source.enable(true);
  });
  afterEach(() => {
    source.dispose();
    surface.remove();
  });
  const button = (name: string) =>
    surface.querySelector(`[data-touch=${name}]`)!;

  it("change d'arme une fois par appui", () => {
    touch("pointerdown", 1, 700, 200, button("swap"));
    touch("pointerup", 1, 700, 200, button("swap"));
    expect([read().switchWeapon, read().switchWeapon]).toEqual([true, false]);
  });

  it("s'accroupit tant que le doigt reste, et n'oublie pas un appui bref", () => {
    touch("pointerdown", 1, 700, 200, button("crouch"));
    expect([read(HOLD).crouch, read().crouch]).toEqual([true, true]);
    touch("pointerup", 1, 700, 200, button("crouch"));
    expect(read().crouch).toBe(false);
    touch("pointerdown", 2, 700, 200, button("crouch"));
    touch("pointerup", 2, 700, 200, button("crouch"));
    expect([read().crouch, read().crouch]).toEqual([true, false]);
  });

  it.each([
    ["jump", "jump"],
    ["crouch", "crouch"],
    ["reload", "reload"],
    ["swap", "switchWeapon"],
    ["use", "use"],
  ] as const)("vise sans déclencher en glissant depuis %s", (name, action) => {
    touch("pointerdown", 1, 700, 200, button(name));
    expect(read()[action]).toBe(false);
    touch("pointermove", 1, 700 - SLIP - 1, 200, button(name));
    const out = read(HOLD);
    expect(out[action]).toBe(false);
    expect(out.yaw).toBeGreaterThan(0);
    touch("pointerup", 1, 650, 200, button(name));
    expect(read()[action]).toBe(false);
    expect(presses).toEqual([]);
  });

  it("saute au relâchement, ou un court instant après si le doigt reste", () => {
    touch("pointerdown", 1, 700, 200, button("jump"));
    // (un pouce tremble toujours un peu)
    touch("pointermove", 1, 700 + SLIP / 2, 200, button("jump"));
    touch("pointerup", 1, 700, 200, button("jump"));
    expect([read().jump, read().jump]).toEqual([true, false]);
    touch("pointerdown", 1, 700, 200, button("jump"));
    expect(read(HOLD / 2).jump).toBe(false);
    expect(read(HOLD).jump).toBe(true);
    touch("pointerup", 1, 700, 200, button("jump"));
    expect(read().jump).toBe(false);
  });

  it("ne déclenche rien si le système reprend le doigt", () => {
    touch("pointerdown", 1, 700, 200, button("jump"));
    touch("pointercancel", 1, 700, 200, button("jump"));
    expect(read().jump).toBe(false);
  });

  it("continue la glissade en visant depuis le bouton tenu", () => {
    touch("pointerdown", 1, 700, 200, button("crouch"));
    read(HOLD);
    touch("pointermove", 1, 640, 200, button("crouch"));
    const out = read();
    expect(out.crouch).toBe(true);
    expect(out.yaw).toBeGreaterThan(0);
  });

  it("annonce les boutons appuyés, puis lâchés", () => {
    touch("pointerdown", 1, 700, 200, button("jump"));
    expect(presses).toEqual([]);
    touch("pointerup", 1, 700, 200, button("jump"));
    touch("pointerdown", 2, 700, 300, button("fire"));
    source.enable(false);
    expect(presses).toEqual([
      ...["jump appuyé", "jump lâché", "fire appuyé", "fire lâché"],
    ]);
  });

  it("se couvre du pouce gauche pendant que le droit vise", () => {
    touch("pointerdown", 1, 80, 200, button("cover"));
    touch("pointerdown", 2, 600, 200);
    // (le pouce qui tient « Couvert » peut bouger sans dévier la visée)
    touch("pointermove", 1, 100, 210, button("cover"));
    expect(read()).toMatchObject({ cover: true, yaw: 0, moveX: 0 });
    touch("pointermove", 2, 620, 200);
    const out = read();
    expect(out.cover).toBe(true);
    expect(out.yaw).toBeLessThan(0);
  });

  it("pose le joystick sous le pouce gauche et avance en poussant", () => {
    touch("pointerdown", 1, 150, 300);
    expect(read()).toMatchObject({ moveX: 0, moveY: 0 });
    touch("pointermove", 1, 150, 300 - STICK_RADIUS);
    expect(read().moveY).toBeCloseTo(1, 6);
    touch("pointerup", 1, 150, 240);
    expect(read().moveY).toBe(0);
  });

  it("repart aussitôt en sens inverse, même très loin du départ", () => {
    touch("pointerdown", 1, 100, 200);
    touch("pointermove", 1, 350, 200);
    expect(read().moveX).toBeCloseTo(1, 6);
    touch("pointermove", 1, 350 - 2 * STICK_RADIUS, 200);
    expect(read().moveX).toBeCloseTo(-1, 6);
  });

  it("vise en glissant à droite, sans bouger le joueur", () => {
    touch("pointerdown", 2, 600, 200);
    touch("pointermove", 2, 640, 180);
    const out = read();
    expect(out.yaw).toBeLessThan(0);
    expect(out.pitch).toBeGreaterThan(0);
    expect(out.moveX).toBe(0);
    expect(read().yaw).toBe(0);
  });

  it("suit plusieurs doigts à la fois", () => {
    touch("pointerdown", 1, 150, 300);
    touch("pointermove", 1, 250, 300);
    touch("pointerdown", 2, 600, 200);
    touch("pointermove", 2, 650, 200);
    touch("pointerdown", 3, 750, 350, button("jump"));
    touch("pointerup", 3, 750, 350, button("jump"));
    const out = read();
    expect(out.moveX).toBeCloseTo(1, 6);
    expect(out.yaw).toBeLessThan(0);
    expect(out.jump).toBe(true);
  });

  it("tire tant que le bouton est tenu, et vise en glissant depuis lui", () => {
    touch("pointerdown", 4, 700, 300, button("fire").firstElementChild!);
    touch("pointermove", 4, 720, 300, button("fire"));
    const out = read();
    expect(out.fire).toBe(true);
    expect(out.yaw).toBeLessThan(0);
    touch("pointercancel", 4, 720, 300, button("fire"));
    expect(read().fire).toBe(false);
  });

  it("garde un tir plus court qu'une image", () => {
    touch("pointerdown", 4, 700, 300, button("fire"));
    touch("pointerup", 4, 700, 300, button("fire"));
    expect(read().fire).toBe(true);
    expect(read().fire).toBe(false);
  });

  it("recharge", () => {
    touch("pointerdown", 5, 700, 200, button("reload"));
    touch("pointerup", 5, 700, 200, button("reload"));
    expect(read().reload).toBe(true);
    expect(read().reload).toBe(false);
  });

  it("met en pause", () => {
    touch("pointerdown", 5, 780, 20, button("pause"));
    expect(read().pause).toBe(true);
  });

  it("ignore la souris", () => {
    touch("pointerdown", 6, 700, 300, button("fire"), "mouse");
    expect(read().fire).toBe(false);
  });
});
