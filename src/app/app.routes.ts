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
    path: "choix",
    loadComponent: () =>
      import("./pages/choice/choice.component").then((m) => m.ChoiceComponent),
  },
  { path: "**", redirectTo: "" },
];
