import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from "@angular/core";
import type { HudState } from "../game/hud-state";
import { WEAPON_NAMES } from "../game/weapon-names";

/** Santé, balles, score et temps */
@Component({
  selector: "app-weapon-hud",
  template: `
    <div class="top">
      <p class="score" [attr.aria-label]="'Score : ' + hud().score">
        <span class="disc" aria-hidden="true"></span>{{ hud().score }}
        @if (hud().goal; as goal) {
          <small>/ {{ goal }}</small>
        }
      </p>
      @if (hud().goal) {
        <p [class.late]="hud().left <= 20" aria-label="Temps restant">
          {{ clock() }}
        </p>
        <p class="rival" [class.ahead]="hud().rival > hud().score">
          <small>Rival</small> {{ hud().rival }}
        </p>
      }
    </div>
    @if (hud().notice; as notice) {
      @for (n of [notice]; track n.id) {
        <p class="notice" role="status">{{ n.text }}</p>
      }
    }
    @if (hud().hurt; as hurt) {
      @for (h of [hurt]; track h.id) {
        <span class="wound"></span>
        <span class="from" [style.rotate.rad]="h.angle"></span>
      }
    }
    @if (hud().alive) {
      <div class="bottom">
        @if (hud().stance === "cover") {
          <p class="cover">À couvert <small>tenir : se cacher</small></p>
        }
        @if (hud().goal) {
          <div
            class="health"
            role="meter"
            aria-label="Santé"
            aria-valuemin="0"
            aria-valuemax="100"
            [attr.aria-valuenow]="hud().health"
            [class.low]="hud().health <= 30"
          >
            <span [style.scale]="hud().health / 100 + ' 1'"></span>
          </div>
        }
        @if (hud().other; as id) {
          @if (hud().device !== "touch") {
            <p class="other">
              {{ names[id] }}
              <small>{{ hud().device === "gamepad" ? "Y" : "molette" }}</small>
            </p>
          }
        }
        <p
          class="ammo"
          [class.arrow]="hud().weapon === 'bow'"
          [class.pebble]="hud().weapon === 'sling'"
          [attr.aria-label]="
            hud().drawTime > 0 || hud().melee
              ? names[hud().weapon]
              : hud().ammo + ' balles'
          "
        >
          @if (hud().weapon !== "revolver" && hud().weapon !== "pair") {
            <small>{{ names[hud().weapon] }}</small>
          }
          @if (hud().melee) {
            <!-- (une lame ne s'use pas) -->
          } @else if (hud().magazine > MANY) {
            <b>{{ hud().reloading ? "…" : hud().ammo }}</b>
            <i></i>
          } @else {
            @for (loaded of rounds(); track $index) {
              <i [class.spent]="!loaded"></i>
            }
          }
        </p>
      </div>
    }
  `,
  styleUrl: "./weapon-hud.component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WeaponHudComponent {
  readonly hud = input.required<HudState>();
  protected readonly names = WEAPON_NAMES;
  /** Au-delà, un nombre au lieu d'une balle dessinée pour chacune */
  protected readonly MANY = 12;
  protected readonly rounds = computed(() => {
    const { ammo, magazine, reloading } = this.hud();
    return Array.from({ length: magazine }, (_, i) => !reloading && i < ammo);
  });
  protected readonly clock = computed(() => {
    const { left } = this.hud();
    return `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
  });
}
