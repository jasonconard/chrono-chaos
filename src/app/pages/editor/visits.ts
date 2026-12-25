import { InjectionToken } from "@angular/core";
import { Visit, type VisitOptions, type Visitor } from "../../game/visit";

/** Tout ce qui vient de Three.js ; remplacé dans les tests */
export interface Visits {
  /** Nul : cette carte n'a aucun sol où se tenir */
  start(options: VisitOptions): Promise<Visitor | null>;
}

export const VISITS = new InjectionToken<Visits>("La visite", {
  providedIn: "root",
  factory: () => ({ start: (options) => Visit.start(options) }),
});
