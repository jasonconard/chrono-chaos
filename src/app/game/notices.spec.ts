import { Notices, READ, SHOWN } from "./notices";

describe("Les messages au centre de l'écran", () => {
  it("retire un message une fois son temps passé", () => {
    const notices = new Notices();
    notices.show({ id: 1, text: "Soin : +50" });
    notices.update(SHOWN - 0.1);
    expect(notices.current?.text).toBe("Soin : +50");
    notices.update(0.2);
    expect(notices.current).toBeNull();
  });

  it("garde l'alerte tant que le danger dure, puis l'enlève aussitôt", () => {
    const notices = new Notices();
    let caught = true;
    notices.show({ id: 1, text: "Un piège !" }, () => caught);
    expect(notices.current?.held).toBe(true);
    notices.update(SHOWN * 3);
    expect(notices.current?.text).toBe("Un piège !");
    caught = false;
    notices.update(1 / 60);
    expect(notices.current).toBeNull();
  });

  it("laisse le dernier message chasser l'alerte, pour tout son temps", () => {
    const notices = new Notices();
    let caught = true;
    notices.show({ id: 1, text: "Un piège !" }, () => caught);
    notices.update(1);
    caught = false;
    notices.show({ id: 2, text: "Poulie bloquée" });
    notices.update(SHOWN - 0.1);
    expect(notices.current?.text).toBe("Poulie bloquée");
    notices.update(0.2);
    expect(notices.current).toBeNull();
  });

  it("fait revenir l'alerte si le danger dure après un autre message", () => {
    const notices = new Notices();
    let caught = true;
    notices.show({ id: 1, text: "Un piège !" }, () => caught);
    notices.show({ id: 2, text: "Vous avez eu Otto !" });
    notices.update(SHOWN + 0.1);
    expect(notices.current?.text).toBe("Un piège !");
    caught = false;
    notices.update(1 / 60);
    expect(notices.current).toBeNull();
  });

  it("laisse lire un coup avant une grosse annonce, et l'annonce avant la suite", () => {
    const notices = new Notices();
    notices.show({ id: 1, text: "Vous avez eu Otto !" });
    notices.show({ id: 2, text: "Encore 3 victimes !", big: true });
    expect(notices.current?.id).toBe(1);
    notices.update(READ + 0.01);
    expect(notices.current?.id).toBe(2);
    notices.show({ id: 3, text: "Soin : +50" });
    expect(notices.current?.id).toBe(2);
    notices.update(READ + 0.01);
    expect(notices.current?.id).toBe(3);
    notices.update(SHOWN + 0.01);
    expect(notices.current).toBeNull();
    // (sinon, tout de suite : trois, deux, un…)
    notices.show({ id: 4, text: "2…", big: true });
    notices.show({ id: 5, text: "1…", big: true });
    expect(notices.current?.id).toBe(5);
    notices.show({ id: 6, text: "Soin : +50" });
    notices.clear();
    notices.update(SHOWN);
    expect(notices.current).toBeNull();
  });
});
