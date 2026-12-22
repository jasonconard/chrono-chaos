import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from "@angular/core";
import type { LinkInfo } from "../net/link";
import type { FrameStats } from "../game/frame-stats";

@Component({
  selector: "app-debug-panel",
  template: `
    @if (stats(); as s) {
      <dl>
        <dt>FPS</dt>
        <dd>{{ s.fps }}</dd>
        <dt>Pire image</dt>
        <dd>{{ s.worst }} ms</dd>
        <dt>Calcul</dt>
        <dd>{{ s.busy.toLocaleString("fr-FR") }} ms</dd>
        <dt>Draw calls</dt>
        <dd>{{ s.drawCalls }}</dd>
        <dt>Triangles</dt>
        <dd>{{ triangles() }}</dd>
        <dt>Rendu</dt>
        <dd>{{ s.api === "webgpu" ? "WebGPU" : "WebGL 2" }}</dd>
        @if (link(); as l) {
          <dt>Liaison</dt>
          <dd>{{ l.relay ? "relais" : "directe" }} {{ l.ping ?? "?" }} ms</dd>
        }
      </dl>
    }
  `,
  styles: `
    dl {
      display: grid;
      grid-template-columns: auto auto;
      gap: 2px 14px;
      margin: 0;
      padding: 8px 12px;
      border-radius: 6px;
      font-size: 0.85rem;
      font-variant-numeric: tabular-nums;
      background: #2a1016cc;
    }
    dd {
      margin: 0;
      font-weight: 700;
      text-align: right;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DebugPanelComponent {
  readonly stats = input.required<FrameStats | null>();
  /** En ligne : chemin et aller-retour */
  readonly link = input<LinkInfo | null>(null);
  protected readonly triangles = computed(() =>
    Math.round(this.stats()?.triangles ?? 0).toLocaleString("fr-FR"),
  );
}
