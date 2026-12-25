import { toBase64 } from "./base64";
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

/** Passe un fichier à une autre app, ou l'enregistre là où ce n'est pas possible */
export async function shareFile(
  name: string,
  bytes: Uint8Array,
): Promise<"shared" | "saved"> {
  const native = nativeFeel();
  if (native?.shareFile) {
    native.shareFile(name, toBase64(bytes));
    return "shared";
  }
  const file = new File([bytes as Uint8Array<ArrayBuffer>], name, {
    type: "application/octet-stream",
  });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return "shared";
    } catch (error) {
      // (refermer la fenêtre de partage n'est pas une erreur)
      if ((error as Error).name === "AbortError") {
        return "shared";
      }
    }
  }
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = name;
  link.click();
  // (le navigateur a besoin d'un instant pour le lire)
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
  return "saved";
}
