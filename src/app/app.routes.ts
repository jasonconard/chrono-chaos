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
    // #/casque?carte=town : se promener dans une carte, un casque sur la tête
    path: "casque",
    loadComponent: () =>
      import("./pages/headset/headset.component").then(
        (m) => m.HeadsetComponent,
      ),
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
    path: "profil",
    loadComponent: () =>
      import("./pages/profile/profile.component").then(
        (m) => m.ProfileComponent,
      ),
  },
  {
    path: "musique",
    loadComponent: () =>
      import("./pages/music/music.component").then((m) => m.MusicComponent),
  },
  {
    path: "arcade",
    loadComponent: () =>
      import("./pages/arcade/arcade.component").then((m) => m.ArcadeComponent),
  },
  {
    path: "ligue",
    loadComponent: () =>
      import("./pages/ligue/ligue.component").then((m) => m.LigueComponent),
  },
  {
    // Créer son personnage, ou en modifier un (?id=…) : Three.js aussi
    path: "creation",
    loadComponent: () =>
      import("./pages/creation/creation.component").then(
        (m) => m.CreationComponent,
      ),
    canDeactivate: [
      (page: { mayLeave(): boolean | Promise<boolean> }) => page.mayLeave(),
    ],
  },
  {
    path: "cartes",
    loadComponent: () =>
      import("./pages/maps/maps.component").then((m) => m.MapsComponent),
  },
  {
    path: "cartes/nouvelle",
    loadComponent: () =>
      import("./pages/maps/new-map.component").then((m) => m.NewMapComponent),
  },
  {
    // Three.js aussi : la maquette
    path: "cartes/hasard",
    loadComponent: () =>
      import("./pages/maps/random-map.component").then(
        (m) => m.RandomMapComponent,
      ),
  },
  {
    path: "cartes/partager",
    loadComponent: () =>
      import("./pages/maps/share-map.component").then(
        (m) => m.ShareMapComponent,
      ),
  },
  {
    path: "cartes/recue",
    loadComponent: () =>
      import("./pages/maps/received-map.component").then(
        (m) => m.ReceivedMapComponent,
      ),
  },
  {
    // Construire une carte (?id=…) : Three.js aussi
    path: "editeur",
    loadComponent: () =>
      import("./pages/editor/editor.component").then((m) => m.EditorComponent),
    canDeactivate: [
      (page: { mayLeave(): Promise<boolean> }) => page.mayLeave(),
    ],
  },
  {
    // Page de test : les personnages et leurs voix
    path: "troupe",
    loadComponent: () =>
      import("./pages/troupe/troupe.component").then((m) => m.TroupeComponent),
  },
  {
    // Page de test : ce que voient, entendent et croient les gardes de l'infiltration
    path: "gardes",
    loadComponent: () =>
      import("./pages/guards/guards.component").then((m) => m.GuardsComponent),
  },
  { path: "**", redirectTo: "" },
];
