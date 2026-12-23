import { Routes } from "@angular/router";

export const routes: Routes = [
  {
    path: "",
    loadComponent: () =>
      import("./pages/title/title.component").then((m) => m.TitleComponent),
  },
  {
    // Three.js n'est téléchargé qu'ici
    path: "jeu",
    loadComponent: () =>
      import("./pages/play/play.component").then((m) => m.PlayComponent),
  },
  {
    path: "en-ligne",
    loadComponent: () =>
      import("./pages/online/online.component").then((m) => m.OnlineComponent),
  },
  {
    path: "reglages",
    loadComponent: () =>
      import("./pages/settings/settings.component").then(
        (m) => m.SettingsComponent,
      ),
  },
  {
    path: "arcade",
    loadComponent: () =>
      import("./pages/arcade/arcade.component").then((m) => m.ArcadeComponent),
  },
  {
    // Page de test : les personnages et leurs voix
    path: "troupe",
    loadComponent: () =>
      import("./pages/troupe/troupe.component").then((m) => m.TroupeComponent),
  },
  { path: "**", redirectTo: "" },
];
