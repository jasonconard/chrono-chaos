/** Ce que l'appareil montre de travers s'il est copié tel quel */
const DROPPED = new Set(["autofocus", "name"]);

const isElement = (node: Node | undefined): node is Element =>
  node?.nodeType === Node.ELEMENT_NODE;

/**
 * Une copie vivante d'une partie de la page, pour l'autre œil. Chaque changement est
 * recopié avant l'image suivante : les animations partent donc ensemble. Elle se regarde
 * seulement : rien ne s'y choisit.
 */
export class Mirror {
  readonly root = document.createElement("div");
  private readonly twins = new WeakMap<Node, Node>();
  private readonly watch = new MutationObserver((news) => this.follow(news));
  private request = 0;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private lit: Element | null = null;

  constructor(private readonly source: HTMLElement) {
    this.root.className = "mirror";
    this.root.inert = true;
    this.root.ariaHidden = "true";
    this.root.append(this.copy(source));
    document.body.append(this.root);
    this.watch.observe(source, {
      ...{ subtree: true, childList: true },
      ...{ attributes: true, characterData: true },
    });
    document.addEventListener("scroll", this.scrolled, true);
    this.source.querySelectorAll("*").forEach((one) => this.scroll(one));
    this.frame();
  }

  dispose(): void {
    this.watch.disconnect();
    document.removeEventListener("scroll", this.scrolled, true);
    cancelAnimationFrame(this.request);
    clearTimeout(this.timer);
    this.root.remove();
  }

  /** Ce qui bouge sans que la page change : images dessinées, jauges, bouton choisi */
  sync(): void {
    for (const canvas of this.source.querySelectorAll("canvas")) {
      // (celui du jeu couvre déjà les deux moitiés)
      if (!("wide" in canvas.dataset)) {
        this.draw(canvas);
      }
    }
    for (const input of this.source.querySelectorAll("input")) {
      const twin = this.twins.get(input) as HTMLInputElement | undefined;
      if (twin && twin.value !== input.value) {
        twin.value = input.value;
      }
    }
    const { activeElement: chosen } = document;
    const lit = chosen?.matches(":focus-visible")
      ? ((this.twins.get(chosen) as Element | undefined) ?? null)
      : null;
    if (lit !== this.lit) {
      this.lit?.removeAttribute("data-lit");
      lit?.setAttribute("data-lit", "");
      this.lit = lit;
    }
  }

  private frame(): void {
    this.sync();
    // (redemandé après l'image : on passe alors derrière tous ceux qui dessinent, tant
    // que leur image peut encore être lue)
    this.timer = setTimeout(() => {
      this.request = requestAnimationFrame(() => this.frame());
    });
  }

  private draw(canvas: HTMLCanvasElement): void {
    const twin = this.twins.get(canvas) as HTMLCanvasElement | undefined;
    const { width, height } = canvas;
    if (!twin || !width || !height) {
      return;
    }
    if (twin.width !== width || twin.height !== height) {
      Object.assign(twin, { width, height });
    }
    const pen = twin.getContext("2d");
    pen?.clearRect(0, 0, width, height);
    pen?.drawImage(canvas, 0, 0);
  }

  private copy(node: Node): Node {
    const twin = node.cloneNode(false);
    if (isElement(twin)) {
      DROPPED.forEach((name) => twin.removeAttribute(name));
    }
    this.twins.set(node, twin);
    node.childNodes.forEach((child) => twin.appendChild(this.copy(child)));
    return twin;
  }

  private forget(node: Node): void {
    this.twins.delete(node);
    node.childNodes.forEach((child) => this.forget(child));
  }

  private follow(news: readonly MutationRecord[]): void {
    // (ce qui est parti a pu changer sans qu'on le voie : s'il revient, on le recopie)
    for (const { removedNodes } of news) {
      for (const node of removedNodes) {
        if (!this.source.contains(node)) {
          this.twins.get(node)?.parentNode?.removeChild(this.twins.get(node)!);
          this.forget(node);
        }
      }
    }
    for (const { type, target, attributeName } of news) {
      const twin = this.twins.get(target);
      if (!twin) {
        continue;
      }
      if (type === "childList") {
        this.children(target, twin);
      } else if (type === "characterData") {
        twin.nodeValue = target.nodeValue;
      } else if (isElement(twin) && !DROPPED.has(attributeName!)) {
        const value = (target as Element).getAttribute(attributeName!);
        if (value === null) {
          twin.removeAttribute(attributeName!);
        } else {
          twin.setAttribute(attributeName!, value);
        }
      }
    }
  }

  /** Les mêmes enfants, dans le même ordre, sans toucher à ceux qui sont déjà en place */
  private children(from: Node, twin: Node): void {
    const wanted = [...from.childNodes].map(
      (child) => this.twins.get(child) ?? this.copy(child),
    );
    const kept = new Set(wanted);
    for (const old of [...twin.childNodes]) {
      if (!kept.has(old)) {
        twin.removeChild(old);
      }
    }
    wanted.forEach((child, i) => {
      const now = twin.childNodes[i] ?? null;
      if (now !== child) {
        twin.insertBefore(child, now);
      }
    });
  }

  private readonly scrolled = ({ target }: Event) => {
    if (isElement(target as Node)) {
      this.scroll(target as Element);
    }
  };

  private scroll(from: Element): void {
    const twin = this.twins.get(from) as Element | undefined;
    if (twin && (from.scrollTop || twin.scrollTop)) {
      twin.scrollTop = from.scrollTop;
    }
    if (twin && (from.scrollLeft || twin.scrollLeft)) {
      twin.scrollLeft = from.scrollLeft;
    }
  }
}
