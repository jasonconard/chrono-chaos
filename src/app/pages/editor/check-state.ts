import { Injectable, computed, inject, signal } from "@angular/core";
import type { Blueprint, Choice } from "../../craft/blueprint";
import type { Fault, Report } from "../../craft/check";
import type { Board } from "./board";
import { EditorState } from "./editor-state";

/** Qui relit et répare la carte, hors du fil principal */
export type Inspector = Pick<Board, "inspect" | "repair">;

/** On relit peu après le dernier geste (ms) */
const QUIET = 500;

/** Ce qui manque à la carte pour bien se jouer, et de quoi le réparer */
@Injectable()
export class CheckState {
  private readonly state = inject(EditorState);
  readonly report = signal<Report | null>(null);
  /** On répare : les boutons attendent */
  readonly busy = signal(false);
  readonly count = computed(() => this.report()?.faults.length ?? 0);
  private inspector: Inspector | null = null;
  private timer = 0;

  listen(inspector: Inspector): void {
    this.inspector = inspector;
  }

  /** La carte a changé */
  look(plan: Blueprint): void {
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => void this.read(plan), QUIET);
  }

  stop(): void {
    window.clearTimeout(this.timer);
    this.inspector = null;
  }

  /** Un défaut, ou tous (`null`) : une seule étape à défaire, quoi qu'il y ait eu */
  async repair(fault: Fault | null): Promise<void> {
    const { state, inspector } = this;
    if (this.busy() || !inspector) {
      return;
    }
    this.busy.set(true);
    const start = state.plan();
    const plan = await inspector.repair(start, fault).catch(warn);
    this.busy.set(false);
    // (on a pu changer autre chose pendant ce temps)
    if (state.plan() !== start) {
      return;
    }
    if (plan) {
      state.commit({ plan, picked: null });
    } else {
      state.say("Là, il faut le faire à la main");
    }
  }

  private async read(plan: Blueprint): Promise<void> {
    const report = await this.inspector?.inspect(plan).catch(warn);
    if (report && plan === this.state.plan()) {
      this.report.set(report);
    }
  }
}

/** Un ouvrier en panne n'arrête pas l'éditeur */
function warn(error: unknown): null {
  console.warn(error);
  return null;
}

/** Ce qu'une ligne du contrôle a à montrer, s'il y a quelque chose à choisir */
export const pickOf = (fault: Fault): Choice | null =>
  fault.kind === "lost" || fault.kind === "ledge"
    ? fault.pick
    : fault.kind === "lonely" || fault.kind === "cramped"
      ? { kind: "hall", at: fault.hall }
      : null;
