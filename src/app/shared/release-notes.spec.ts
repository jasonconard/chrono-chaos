import ngsw from "../../../ngsw-config.json";
import { RELEASE_NOTES, VERSION_NAME, dayOf, newsSince } from "./release-notes";

const note = (version: string) => ({ version, date: "2026-12-26", notes: [] });

describe("les notes de version", () => {
  it("portent le même numéro que le hors-ligne", () => {
    expect(ngsw.appData.version).toBe(VERSION_NAME);
  });

  it("disent toutes quelque chose, en phrases, avec un numéro à soi", () => {
    for (const { version, date, notes } of RELEASE_NOTES) {
      expect(version).toMatch(/^\d+\.\d+\.\d+$/);
      expect(date).toMatch(/^\d{4}-\d\d-\d\d$/);
      expect(notes.length).toBeGreaterThan(0);
      expect(notes.every((text) => /[.…!]$/.test(text))).toBe(true);
    }
    const all = RELEASE_NOTES.map(({ version }) => version);
    expect(new Set(all).size).toBe(all.length);
  });

  it("montrent tout ce qu'on a manqué", () => {
    const all = [note("0.1.2"), note("0.1.1"), note("0.1.0")];
    const seen = (mine: string) =>
      newsSince(all, mine).map(({ version }) => version);
    expect(seen("0.1.0")).toEqual(["0.1.2", "0.1.1"]);
    expect(seen("0.1.2")).toEqual(["0.1.2"]);
    expect(seen("0.0.9")).toEqual(["0.1.2"]);
  });

  it("disent le jour en français", () => {
    expect(dayOf(note("0.1.0"))).toBe("26 décembre 2026");
  });
});
