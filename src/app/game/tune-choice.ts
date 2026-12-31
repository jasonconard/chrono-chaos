import {
  type Place,
  TUNES,
  type TuneId,
  besideTune,
  homeTune,
} from "../audio/tunes";
import { type MapId, knownMap } from "../sim/maps";

const KEY = "fps-tunes";

type Choices = Partial<Record<Place, TuneId>>;

function load(): Choices {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Record<
      string,
      unknown
    > | null;
    const known = TUNES.flatMap(({ home }) => {
      const id = TUNES.find((tune) => tune.id === saved?.[home])?.id;
      return id ? [[home, id] as const] : [];
    });
    return Object.fromEntries(known);
  } catch {
    return {};
  }
}

function save(choices: Choices): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(choices));
  } catch {
    // (stockage interdit : le choix vaut pour cette fois)
  }
}

/** Le morceau de cet endroit : celui qu'on a choisi, sinon le sien */
export const chosenTune = (place: Place): TuneId =>
  load()[place] ?? homeTune(place).id;

export function chooseTune(place: Place, id: TuneId): void {
  const choices = { ...load(), [place]: id };
  if (id === homeTune(place).id) {
    delete choices[place];
  }
  save(choices);
}

export const forgetTunes = (): void => save({});

/** Au moins un endroit n'a plus sa musique d'origine */
export const changedTunes = (): boolean => Object.keys(load()).length > 0;

/** La musique d'une partie, qu'on peut changer en pause */
export class MatchTune {
  /** `place` : où retenir le choix ; nul sur la carte d'un autre auteur */
  private constructor(
    public id: TuneId,
    private readonly place: MapId | null,
  ) {}

  /** Sur une carte du jeu ; nul s'il n'y a pas de musique */
  static on(room: string): MatchTune | null {
    const map = knownMap(room);
    return map && new MatchTune(chosenTune(map), map);
  }

  /** Sur une carte bâtie : la musique voulue par son auteur */
  static by(wanted: MapId | null): MatchTune | null {
    return wanted && new MatchTune(homeTune(wanted).id, null);
  }

  step(by: 1 | -1): void {
    this.id = besideTune(this.id, by);
    if (this.place) {
      chooseTune(this.place, this.id);
    }
  }
}
