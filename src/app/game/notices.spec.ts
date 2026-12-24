import { Notices, SHOWN } from "./notices";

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
});
