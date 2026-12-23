import type { CapacitorConfig } from "@capacitor/cli";

/** L'application Android : le même jeu, servi depuis l'APK dans une vue web */
const config: CapacitorConfig = {
  appId: "com.conardjason.fpsarcade",
  appName: "Chrono Chaos",
  webDir: "dist/mobile-arcade-fps",
  backgroundColor: "#2a1016",
};

export default config;
