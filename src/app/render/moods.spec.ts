import type { Hour, Weather } from "./moods";
import { MODEL_LIGHTS, MOODS, craftMood } from "./moods";

const HOURS: readonly Hour[] = ["day", "dusk", "night"];
const WEATHERS: readonly Weather[] = ["clear", "rain", "sand"];
/** À quel point ce soleil est haut (0 : à l'horizon, 1 : au-dessus) */
const height = ([x, y, z]: readonly [number, number, number]) =>
  y / Math.hypot(x, y, z);
/** La clarté d'une couleur « #rrggbb », de 0 à 1 */
const bright = (hex: string) =>
  [1, 3, 5].reduce((sum, i) => sum + parseInt(hex.slice(i, i + 2), 16), 0) /
  765;

describe("le ciel et la lumière d'une carte faite de modules", () => {
  it("reste le soir d'avant quand rien n'est réglé", () => {
    const before = {
      background: "#e8a06a",
      sky: ["#d8b8c0", "#8a5a48", 1.5],
      sun: ["#ffb878", 2.6],
      from: [-13, 10, 9],
      haze: ["#e0986a", 40, 150],
    };
    expect(craftMood()).toEqual(before);
    expect(craftMood({ tune: "castle" })).toEqual(before);
    expect(craftMood({ hour: "dusk", weather: "clear" })).toEqual(before);
  });

  it("monte le soleil le jour, et assombrit la nuit", () => {
    const [day, dusk, night] = HOURS.map((hour) => craftMood({ hour }));
    expect(height(day!.from)).toBeGreaterThan(height(dusk!.from) + 0.2);
    expect(bright(night!.background)).toBeLessThan(0.3);
    expect(bright(day!.background)).toBeGreaterThan(bright(dusk!.background));
  });

  it("garde le soleil au même endroit, quel que soit le temps", () => {
    for (const hour of HOURS) {
      for (const weather of WEATHERS) {
        expect(craftMood({ hour, weather }).from).toEqual(
          MOODS.craft[hour].from,
        );
      }
    }
  });

  it("voile le soleil sous la pluie, et laisse une brume à refermer", () => {
    for (const hour of HOURS) {
      const [clear, rain] = [
        ...[craftMood({ hour }), craftMood({ hour, weather: "rain" })],
      ];
      expect(rain!.sun[1]).toBeLessThan(clear!.sun[1] / 2);
      for (const weather of WEATHERS) {
        // (la tempête de sable referme la brume : il en faut une)
        expect(craftMood({ hour, weather }).haze).toBeDefined();
      }
    }
  });

  it("éclaire la maquette selon l'heure, sans jamais la perdre dans le noir", () => {
    const [day, dusk, night] = HOURS.map((hour) => MODEL_LIGHTS[hour]);
    expect(dusk).toMatchObject({
      sky: ["#dfe2ff", "#c08a62", 1.9],
      sun: ["#ffcb8c", 3.3],
      from: [-7, 9, 6],
    });
    const power = ({ sky, sun }: typeof day & object) =>
      sky[2] * bright(sky[0]) + sun[1] * bright(sun[0]);
    expect(power(night!)).toBeLessThan(power(day!));
    expect(power(night!)).toBeGreaterThan(power(dusk!) * 0.5);
    // (de jour, les lampes comptent moins)
    expect(day!.lamps).toBeLessThan(dusk!.lamps);
    expect(night!.lamps).toBeGreaterThan(dusk!.lamps);
  });
});
