import { nativeFeel } from "./native-feel";

/** Passe un texte à une autre app, ou le copie là où ce n'est pas possible */
export async function share(text: string): Promise<"shared" | "copied"> {
  const native = nativeFeel();
  // (une app plus ancienne ne sait pas encore partager)
  if (native?.share) {
    native.share(text);
    return "shared";
  }
  if ("share" in navigator) {
    // (refermer la fenêtre de partage n'est pas une erreur)
    await navigator.share({ text }).catch(() => undefined);
    return "shared";
  }
  await (navigator as Navigator).clipboard.writeText(text);
  return "copied";
}
