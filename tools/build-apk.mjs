// Construit l'APK de test avec le Java d'Android Studio, et le pose dans dist/ pour
// que « tools/serve-https.mjs » le propose au téléphone.
//   npm run apk
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const first = (...paths) => paths.find((p) => p && fs.existsSync(p));
const java = first(
  "/Applications/Android Studio.app/Contents/jbr/Contents/Home",
  process.env.JAVA_HOME,
);
const sdk = first(
  process.env.ANDROID_HOME,
  path.join(os.homedir(), "Library/Android/sdk"),
);
if (!java || !sdk) {
  console.error("Il faut Android Studio (Java 21 et le SDK Android).");
  process.exit(1);
}

execFileSync("./gradlew", ["assembleDebug", "--console=plain", "-q"], {
  cwd: "android",
  stdio: "inherit",
  env: { ...process.env, JAVA_HOME: java, ANDROID_HOME: sdk },
});
const apk = "dist/fps-arcade.apk";
fs.copyFileSync("android/app/build/outputs/apk/debug/app-debug.apk", apk);
console.log(`${apk} : ${(fs.statSync(apk).size / 1e6).toFixed(1)} Mo`);
