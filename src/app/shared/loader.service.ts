import { Injectable, computed, inject, signal } from "@angular/core";
import { Router } from "@angular/router";
import { SwUpdate } from "@angular/service-worker";
import {
  Manifest,
  Step,
  fetchAll,
  percentOf,
  printsOf,
  stepsOf,
} from "./downloads";
import { RELEASE_NOTES, ReleaseNote, latestNotes } from "./release-notes";

const KEY = "fps-files";
/** Fichiers demandés à la fois, devant la jauge puis pendant qu'on joue */
const [LANES, BEHIND] = [12, 3];
/** Sans nouvelles après ce temps, le jeu s'ouvre sans attendre (ms) */
const PATIENCE = 12_000;
/** Entre deux regards sur ce que la mise à jour a déjà pris (ms) */
const GLANCE = 300;

export type Phase = "none" | "first" | "update" | "cut";

/**
 * Le chargement du départ. Le hors-ligne d'Angular prend les fichiers un par un : à la
 * première visite, on les demande nous-mêmes, plusieurs à la fois, et il les garde au
 * passage. À une mise à jour, il recopie ce qui n'a pas changé ; on montre le reste.
 */
@Injectable({ providedIn: "root" })
export class LoaderService {
  private readonly updates = inject(SwUpdate);
  private readonly router = inject(Router);
  readonly steps = signal<readonly Step[]>([]);
  /** Fichiers arrivés, étape par étape */
  readonly done = signal<readonly number[]>([]);
  readonly phase = signal<Phase>("none");
  /** Les nouveautés, pour patienter */
  readonly notes = signal<readonly ReleaseNote[]>(RELEASE_NOTES.slice(0, 1));
  readonly percent = computed(() =>
    this.steps().length ? percentOf(this.steps(), this.done()) : 0,
  );

  async start(): Promise<void> {
    if (!this.updates.isEnabled) {
      return;
    }
    const have = saved();
    // (une partie ouverte par un lien a son propre écran de chargement)
    if (!have && !location.hash.startsWith("#/jeu")) {
      this.phase.set("first");
    }
    try {
      const news = await this.news();
      const quiet = news === "none" || news === "late";
      // (sans réponse, on demande quand même : il garde les fichiers au passage)
      const keeps = news !== "late" || !!navigator.serviceWorker?.controller;
      if (!quiet || (!have && keeps)) {
        await this.load(quiet ? null : news, have ?? new Set());
      }
    } catch {
      this.cut();
      return;
    }
    // (rien à montrer, ou pas de nouvelles)
    if (!this.steps().length) {
      this.phase.set("none");
    }
  }

  /** On joue tout de suite : le reste arrive pendant ce temps */
  skip(): void {
    this.phase.set("none");
  }

  protected restart(): void {
    location.reload();
  }

  /** L'empreinte d'une nouvelle version, « none » s'il n'y en a pas */
  private news(): Promise<string> {
    return new Promise((resolve) => {
      const heard = this.updates.versionUpdates.subscribe((event) => {
        if (event.type === "VERSION_DETECTED") {
          resolve(event.version.hash);
        }
      });
      const late = setTimeout(() => resolve("late"), PATIENCE);
      void this.updates
        .checkForUpdate()
        .then(
          () => resolve("none"),
          () => resolve("late"),
        )
        .finally(() => {
          clearTimeout(late);
          heard.unsubscribe();
        });
    });
  }

  private async load(
    version: string | null,
    have: ReadonlySet<string>,
  ): Promise<void> {
    const answer = await fetch("ngsw.json", { cache: "no-store" });
    const manifest = (await answer.json()) as Manifest;
    const steps = stepsOf(manifest, have);
    this.done.set(steps.map(() => 0));
    this.steps.set(steps);
    if (version) {
      const news = await latestNotes();
      this.notes.update((mine) => (news.length ? news : mine));
    }
    // (jamais par-dessus une partie ou un écran où l'on est déjà)
    if (version && this.phase() === "none" && this.router.url === "/") {
      this.phase.set("update");
    }
    const whole = version
      ? await this.watch(version, steps)
      : await this.fill(steps);
    if (!whole) {
      this.cut();
      return;
    }
    save(manifest);
    const watched = this.phase() !== "none";
    if (version && watched) {
      this.restart();
    } else {
      this.phase.set("none");
    }
  }

  private fill(steps: readonly Step[]): Promise<boolean> {
    const lanes = () => (this.phase() === "none" ? BEHIND : LANES);
    const at = new Map(
      steps.flatMap(({ urls }, i) => urls.map((url) => [url, i] as const)),
    );
    return fetchAll([...at.keys()], take, lanes, (url) =>
      this.done.update((done) =>
        done.map((count, i) => (i === at.get(url) ? count + 1 : count)),
      ),
    );
  }

  /** La mise à jour se fait à côté : on compte ce qui est arrivé dans sa réserve */
  private async watch(
    version: string,
    steps: readonly Step[],
  ): Promise<boolean> {
    let over: boolean | null = null;
    // (rejoint la vérification en cours, qui finit avec la mise à jour)
    void this.updates.checkForUpdate().then(
      (ready) => (over = ready),
      () => (over = false),
    );
    const here = new Set<string>();
    while (over === null) {
      await new Promise((next) => setTimeout(next, GLANCE));
      const names = (await caches.keys()).filter(
        (name) => name.includes(version) && name.endsWith(":cache"),
      );
      for (const name of names) {
        for (const { url } of await (await caches.open(name)).keys()) {
          here.add(new URL(url).pathname);
        }
      }
      this.done.set(
        steps.map(({ urls }) => urls.filter((url) => here.has(url)).length),
      );
    }
    return over;
  }

  /** Le réseau a lâché : on le dit à qui attendait, et on reprendra la prochaine fois */
  private cut(): void {
    if (this.phase() !== "none") {
      this.phase.set("cut");
    }
  }
}

async function take(url: string): Promise<boolean> {
  try {
    const answer = await fetch(url);
    // (gardé au passage : on n'a pas besoin de le lire)
    void answer.body?.cancel();
    return answer.ok;
  } catch {
    return false;
  }
}

function saved(): Set<string> | null {
  try {
    const prints = localStorage.getItem(KEY);
    return prints ? new Set(prints.split(" ")) : null;
  } catch {
    return null;
  }
}

function save(manifest: Manifest): void {
  try {
    localStorage.setItem(KEY, printsOf(manifest).join(" "));
  } catch {
    // (plein ou interdit : la jauge reviendra, sans rien retélécharger)
  }
}
