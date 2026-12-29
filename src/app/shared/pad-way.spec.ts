import { type Box, type Way, wayTo } from "./pad-way";

/** x, y, largeur, hauteur ; et la rangée ou la liste dont il fait partie */
const box = (x: number, y: number, w: number, h: number, kin = "a"): Box => ({
  ...{ left: x, top: y, right: x + w, bottom: y + h, kin },
});

/** Le menu principal : trois largeurs, sur deux colonnes */
const TITLE = {
  quick: box(40, 200, 306, 62),
  arcade: box(40, 268, 158, 50),
  online: box(204, 268, 142, 50),
  cast: box(40, 324, 158, 50),
  league: box(204, 324, 142, 50),
  editor: box(40, 380, 306, 50),
  plate: box(460, 310, 250, 62, "clock"),
  gear: box(740, 16, 52, 52, "page"),
  me: box(740, 76, 52, 52, "page"),
};

const go = <T extends Record<string, Box>>(
  all: T,
  from: keyof T,
  ways: readonly Way[],
) => {
  const names = Object.keys(all);
  const boxes = Object.values(all);
  let at = names.indexOf(from as string);
  let lane: number | null = null;
  return ways.map((way) => {
    const found = wayTo(boxes, at, way, lane);
    at = found.at;
    lane = found.lane;
    return names[at];
  });
};

describe("wayTo", () => {
  it("descend le menu principal sans sauter de rangée", () => {
    expect(go(TITLE, "quick", ["down", "down", "down"])).toEqual([
      ...["arcade", "cast", "editor"],
    ]);
    expect(go(TITLE, "editor", ["up", "up", "up"])).toEqual([
      ...["cast", "arcade", "quick"],
    ]);
  });

  it("garde sa colonne en traversant un bouton large", () => {
    expect(go(TITLE, "online", ["down", "down", "up", "up", "up"])).toEqual([
      ...["league", "editor", "league", "online", "quick"],
    ]);
  });

  it("va de côté, jusqu'aux boutons de l'autre bord", () => {
    expect(go(TITLE, "arcade", ["right", "right"])).toEqual([
      ...["online", "plate"],
    ]);
    expect(go(TITLE, "plate", ["left"])).toEqual(["league"]);
    expect(go(TITLE, "gear", ["down", "down"])).toEqual(["me", "plate"]);
    expect(go(TITLE, "plate", ["up"])).toEqual(["me"]);
  });

  it("boucle de haut en bas, mais s'arrête aux bords de côté", () => {
    const list = { a: box(0, 0, 100, 40), b: box(0, 50, 100, 40) };
    expect(go(list, "a", ["up"])).toEqual(["b"]);
    expect(go(list, "b", ["down"])).toEqual(["a"]);
    expect(go(list, "a", ["right"])).toEqual(["a"]);
  });

  it("boucle dans sa colonne plutôt que de filer à l'autre bout de l'écran", () => {
    const page = { ...TITLE, install: box(730, 440, 70, 56, "page") };
    expect(go(page, "editor", ["down", "down"])).toEqual(["quick", "arcade"]);
    expect(go(page, "quick", ["up"])).toEqual(["editor"]);
    expect(go(page, "me", ["down", "down"])).toEqual(["plate", "install"]);
  });

  it("descend quand même vers une page étroite, sans rien d'autre dessous", () => {
    const page = {
      ...{ play: box(700, 0, 100, 50, "head"), card: box(0, 66, 200, 90) },
    };
    expect(go(page, "play", ["down", "up"])).toEqual(["card", "play"]);
  });

  it("reste sur sa rangée avant d'aller au plus près", () => {
    const page = {
      ...{ less: box(590, 185, 34, 30, "bots"), easy: box(480, 227, 60, 26) },
      advised: box(290, 190, 66, 22, "game"),
    };
    expect(go(page, "less", ["left"])).toEqual(["advised"]);
  });

  it("passe par la dernière rangée d'une grille, même incomplète", () => {
    const grid = {
      ...{ a: box(0, 0, 90, 50, "g"), b: box(100, 0, 90, 50, "g") },
      ...{ c: box(200, 0, 90, 50, "g"), d: box(0, 60, 90, 50, "g") },
      under: box(0, 120, 290, 50),
    };
    expect(go(grid, "c", ["down", "down"])).toEqual(["d", "under"]);
  });

  it("reste dans sa colonne quand la voisine est décalée", () => {
    const cards = {
      ...{ a: box(0, 0, 200, 40, "l1"), b: box(0, 70, 200, 40, "l2") },
      ...{ c: box(220, 45, 200, 40, "r1") },
    };
    expect(go(cards, "a", ["down"])).toEqual(["b"]);
  });
});
