import { beforeEach, describe, expect, it } from "vitest";
import { portraitOf } from "../game/creations";
import { faceOf, forgetFaces, keepFace } from "../game/faces";
import { FaceMail } from "./face-mail";

const FACE = "data:image/webp;base64,AAAA";
const OTHER = "data:image/webp;base64,BBBB";

describe("les visages des personnages créés par les autres", () => {
  beforeEach(() => {
    localStorage.clear();
    forgetFaces();
  });

  it("partent une seule fois, et de nouveau s'ils changent", () => {
    const posted: (readonly unknown[])[] = [];
    const link = {
      send: (sure: boolean, message: readonly unknown[]) =>
        void (sure && posted.push(message)),
    };
    const mail = new FaceMail(link);
    mail.send([{ id: "a", portrait: FACE }]);
    mail.send([
      { id: "a", portrait: FACE },
      { id: "b", portrait: "" },
    ]);
    expect(posted).toEqual([["face", "a", FACE]]);
    mail.send([{ id: "a", portrait: OTHER }]);
    expect(posted.at(-1)).toEqual(["face", "a", OTHER]);
  });

  it("se montrent à la place de celui de la troupe", () => {
    expect(portraitOf("victoria", "a")).toContain("victoria.webp");
    expect(keepFace("a", FACE)).toBe(true);
    expect(portraitOf("victoria", "a")).toBe(FACE);
    forgetFaces();
    expect(faceOf("a")).toBe("");
  });

  it("sont refusés s'ils sont trop lourds ou ne sont pas des images", () => {
    expect(keepFace("a", "https://ailleurs.example/x.png")).toBe(false);
    expect(keepFace("a", `${FACE}');color:red`)).toBe(false);
    expect(keepFace("a", FACE + "A".repeat(50_000))).toBe(false);
    expect(keepFace(3, FACE)).toBe(false);
    expect(faceOf("a")).toBe("");
  });

  it("ne s'entassent pas sans fin", () => {
    for (let i = 0; i < 100; i++) {
      keepFace(`f${i}`, FACE);
    }
    expect(faceOf("f0")).toBe("");
    expect(faceOf("f99")).toBe(FACE);
  });
});
