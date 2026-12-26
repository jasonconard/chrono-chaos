import { ApplicationConfig, isDevMode } from "@angular/core";
import {
  provideRouter,
  withComponentInputBinding,
  withHashLocation,
} from "@angular/router";
import { provideServiceWorker } from "@angular/service-worker";
import { routes } from "./app.routes";
import { isNativeApp } from "./shared/native";

// Sans zone.js : la boucle de jeu ne réveille jamais la détection de changements
export const appConfig: ApplicationConfig = {
  providers: [
    // (adresses en #/… : GitHub Pages ne sert que index.html)
    provideRouter(routes, withHashLocation(), withComponentInputBinding()),
    provideServiceWorker("ngsw-worker.js", {
      // (l'app contient déjà tous ses fichiers)
      enabled: !isDevMode() && !isNativeApp(),
      // (la jauge du départ l'attend)
      registrationStrategy: "registerImmediately",
    }),
  ],
};
