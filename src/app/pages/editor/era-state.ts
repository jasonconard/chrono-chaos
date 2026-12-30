import { Injectable, inject, linkedSignal, untracked } from "@angular/core";
import type { Era, Hall } from "../../craft/blueprint";
import { DRESSES, type Paint } from "../../craft/dresses";
import { isExtra } from "../../craft/extras";
import { KITS, eraIn } from "../../craft/sheets";
import { EditorState } from "./editor-state";

const NAMES: Readonly<Record<Era, string>> = {
  ...{ town: "Western", castle: "Château", tower: "Bureaux" },
  ...{ alley: "Ruelles", planet: "Planète", manor: "Villa" },
  karaoke: "Tokyo",
};

/** Un univers à choisir : son nom, et les couleurs de sa première ambiance */
export interface Universe {
  readonly id: Era;
  readonly name: string;
  readonly paints: readonly Paint[];
}

/** Ceux dont le kit est prêt */
export const UNIVERSES: readonly Universe[] = (Object.keys(KITS) as Era[]).map(
  (id) => {
    const { paints } = Object.values(DRESSES).find(
      ({ era = "town" }) => era === id,
    )!;
    const seen = [paints.high, paints.low, paints.floor];
    return { id, name: NAMES[id], paints: seen.filter((one) => !!one) };
  },
);

/** L'univers d'une salle : celui de son habillage */
export const eraOf = (hall: Pick<Hall, "dress">): Era =>
  DRESSES[hall.dress]?.era ?? "town";

/** De quel univers viennent les salles et les objets qu'on propose ; la carte les mélange */
@Injectable()
export class EraState {
  private readonly state = inject(EditorState);
  /** (en ouvrant une carte, celui de sa dernière salle) */
  readonly era = linkedSignal<number, Era>({
    source: () => this.state.opened(),
    computation: () => {
      const last = untracked(this.state.plan).halls.at(-1);
      return last ? eraOf(last) : "town";
    },
  });

  /** Ce qui vient de cet univers, dans une liste de pièces ; les figurants vont partout */
  readonly mine = ({ id }: { readonly id: string }): boolean =>
    isExtra({ piece: id }) || eraIn(id) === this.era();
}
