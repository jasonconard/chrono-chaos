import { cleanName } from "../net/code";

const NAME = "fps-name";

/** Le nom qu'on s'est donné, pour jouer en ligne et signer ses cartes ; vide : aucun */
export function myName(): string {
  try {
    return cleanName(localStorage.getItem(NAME), "");
  } catch {
    return "";
  }
}

export function rename(name: string): void {
  try {
    localStorage.setItem(NAME, name);
  } catch {
    // (stockage interdit : le nom vaut pour cette fois)
  }
}
