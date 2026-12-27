import { Mirror } from "./mirror";

describe("la copie de l'écran, pour l'autre œil", () => {
  let page: HTMLElement;
  let mirror: Mirror;
  const open = (html: string) => {
    page = document.createElement("main");
    page.innerHTML = html;
    document.body.append(page);
    mirror = new Mirror(page);
  };
  /** Les changements arrivent juste après le code qui les fait */
  const settle = () => Promise.resolve();
  const same = () =>
    expect(mirror.root.firstElementChild!.outerHTML).toBe(page.outerHTML);
  afterEach(() => {
    mirror.dispose();
    page.remove();
  });

  it("montre la même chose, sans qu'on puisse y choisir", () => {
    open("<p class='a'>Vie <b>100</b></p>");
    same();
    expect(mirror.root.inert).toBe(true);
    expect(mirror.root.ariaHidden).toBe("true");
  });

  it("suit textes, attributs, ajouts, retraits et déplacements", async () => {
    open("<p>Vie</p><i>un</i><i>deux</i><i>trois</i>");
    const [p, one, two, three] = [...page.children] as HTMLElement[];
    const twin = mirror.root.querySelector("p");
    p!.firstChild!.nodeValue = "Mort";
    p!.className = "rouge";
    p!.style.width = "3px";
    two!.remove();
    page.insertBefore(three!, one!);
    const fresh = document.createElement("u");
    page.append(fresh);
    fresh.append("neuf");
    await settle();
    same();
    // (le même élément qu'avant : ses animations continuent)
    expect(mirror.root.querySelector("p")).toBe(twin);
    p!.removeAttribute("class");
    two!.textContent = "changé dehors";
    await settle();
    page.append(two!);
    await settle();
    same();
  });

  it("suit une jauge, et montre le bouton choisi", async () => {
    open("<input type='range' name='son' value='10' /><button>Ok</button>");
    const twin = mirror.root.querySelector("input")!;
    expect(twin.hasAttribute("name")).toBe(false);
    page.querySelector("input")!.value = "70";
    page.querySelector("button")!.focus({
      focusVisible: true,
    } as FocusOptions);
    mirror.sync();
    expect(twin.value).toBe("70");
    expect(mirror.root.querySelector("[data-lit]")?.tagName).toBe("BUTTON");
    page.querySelector("button")!.blur();
    mirror.sync();
    expect(mirror.root.querySelector("[data-lit]")).toBeNull();
  });

  it("disparaît, et ne suit plus rien", () => {
    open("<p>Vie</p>");
    mirror.dispose();
    expect(document.querySelector(".mirror")).toBeNull();
  });
});
