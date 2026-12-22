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
  { path: "**", redirectTo: "" },
];
