import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from "@angular/core";
import { ALARM, HudState, clock } from "../game/hud-state";
import type { ZoneState } from "../game/standings";
import { WEAPON_NAMES } from "../game/weapon-names";
import { KIT } from "../sim/kits";
import { LETTERS, sided } from "../sim/quests";
import { BoostComponent } from "./boost.component";
import { NewsComponent } from "./news.component";
import { MedalComponent } from "../shared/medal.component";
import { IconComponent } from "../shared/icon.component";

const KEYS = {
  keyboard: { cover: "E", swap: "molette", use: "F", fire: "Clic", can: "R" },
  gamepad: { cover: "LT", swap: "Y", use: "RB", fire: "RT", can: "X" },
};

const STRIKES = { fists: "Frapper", can: "Lancer", gun: "Tirer" } as const;

/** Santé, balles, score et temps */
@Component({
  selector: "app-weapon-hud",
  imports: [BoostComponent, IconComponent, MedalComponent, NewsComponent],
  template: `
    @if (!hud().stealth) {
      <div
        class="top"
        [class.wide]="
          long() ||
          (limit() ?? 0) >= 50 ||
          hud().mode === 'virus' ||
          horde() ||
          escort() ||
          hud().unit
        "
      >
        @if (!calm()) {
          <p
            class="score"
            [attr.aria-label]="
              (hud().mode === 'survival'
                ? 'Vies : '
                : hud().mode === 'virus'
                  ? 'Sains : '
                  : horde()
                    ? 'Vague '
                    : timed()
                      ? 'Victimes : '
                      : 'Score : ') + hud().score
            "
          >
            @if (hud().goal && hud().mode === "survival") {
              <app-icon class="gold" name="heart" />
            } @else if (hud().goal && us()) {
              <small class="gold">Nous</small>
            } @else if (hud().unit) {
              <!-- (seul : pas de rang) -->
            } @else if (limit()) {
              <small class="gold">n° {{ hud().place }}</small>
            } @else if (horde()) {
              <small class="gold">Vague</small>
            } @else if (!hud().goal) {
              <span class="disc" aria-hidden="true"></span>
            }
            {{ escort() ? clock(hud().score) : hud().score }}
            @if (hud().unit; as unit) {
              <small>{{ unit }}</small>
            } @else if (limit(); as goal) {
              <small>/ {{ goal }}</small>
            } @else if (timed()) {
              <small>victime{{ hud().score > 1 ? "s" : "" }}</small>
            } @else if (hud().mode === "virus") {
              <small>sain{{ hud().score > 1 ? "s" : "" }}</small>
            }
          </p>
        }
        @if (hud().goal && !calm()) {
          <p
            class="clock"
            [class.gold]="hud().left <= 20"
            [class.dire]="timed() && hud().left <= ALARM"
            [attr.aria-label]="endless() ? 'Temps écoulé' : 'Temps restant'"
          >
            {{ clock(endless() ? hud().played : hud().left) }}
          </p>
          @if (hud().unit && !hud().rival) {
            <!-- (rien à surveiller) -->
          } @else if (
            hud().unit ||
            hud().mode === "survival" ||
            timed() ||
            hud().mode === "virus" ||
            horde()
          ) {
            <p class="rival">
              {{ hud().rivalScore }} <small>{{ hud().rival }}</small>
            </p>
          } @else {
            <p
              class="rival"
              [class.them]="us()"
              [class.ahead]="hud().place > 1"
            >
              @if (hud().place > 1) {
                <app-icon name="trophy" />
              }
              <small [class.long]="long()">{{ hud().rival }}</small>
              {{ escort() ? clock(hud().rivalScore) : hud().rivalScore }}
            </p>
          }
        }
      </div>
    }
    @if (hud().zones || hud().quest) {
      <div class="aim">
        @for (zone of hud().zones; track $index) {
          <span
            class="zone"
            role="img"
            [class]="zone.side ?? ''"
            [class.taking]="zone.taker"
            [style.--taker]="'var(--' + zone.taker + ')'"
            [style.--part]="zone.taken * 100 + '%'"
            [attr.aria-label]="told(zone, $index)"
          >
            <b>{{ LETTERS[$index] }}</b>
          </span>
        }
        @if (hud().quest; as quest) {
          <p class="quest" [class.sick]="hud().sick">{{ quest }}</p>
        }
      </div>
    }
    @if (!hud().stealth && hud().aim; as aim) {
      @for (one of [aim]; track one.medal) {
        <p class="medal"><app-medal [medal]="one.medal" />{{ one.line }}</p>
      }
    }
    @if (hud().sick) {
      <span class="fever"></span>
    }
    <app-news
      [class.low]="!!hud().stealth"
      [notice]="hud().notice"
      [line]="hud().line ?? null"
    />
    @if (hud().peril) {
      <span class="peril" [style.opacity]="hud().peril"><i></i></span>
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
        @if (hud().shelter && hud().stance !== "cover" && key(); as k) {
          <p class="plate tip">
            <b>{{ k.cover }}</b> Se couvrir
          </p>
        }
        @if (hud().door && key(); as k) {
          <p class="plate tip">
            <b>{{ k.use }}</b> {{ hud().door }}
          </p>
        }
        @if (hud().stealth; as stealth) {
          @if (key(); as k) {
            <p class="plate tip">
              <b>{{ k.fire }}</b> {{ STRIKES[stealth.hand] }}
            </p>
            @if (stealth.cans > 0) {
              <p class="plate tip">
                <b>{{ k.can }}</b>
                {{ stealth.hand === "can" ? "Ranger" : "Canette" }}
              </p>
            }
          }
        }
        @if (hud().charms; as charms) {
          <p
            class="plate charms"
            role="img"
            [attr.aria-label]="
              charms > 1 ? charms + ' talismans' : 'Un talisman'
            "
          >
            @for (one of "·".repeat(charms); track $index) {
              <app-icon name="charm" />
            }
          </p>
        }
        @if (hud().boost; as boost) {
          <app-boost [boost]="boost" />
        }
        <div class="plate state">
          @if (hud().goal && (!hud().unit || hud().stealth)) {
            <div
              class="health"
              role="meter"
              aria-label="Santé"
              aria-valuemin="0"
              aria-valuemax="100"
              [attr.aria-valuenow]="hud().health"
              [class.low]="hud().peril > 0"
            >
              <app-icon name="heart" />
              <span class="bar">
                <span [style.scale]="hud().health / 100 + ' 1'"></span>
              </span>
              <b>{{ hud().health }}</b>
              @if (hud().armor) {
                <span
                  class="armor"
                  role="meter"
                  aria-label="Armure"
                  aria-valuemin="0"
                  [attr.aria-valuemax]="ARMOR"
                  [attr.aria-valuenow]="hud().armor"
                >
                  <app-icon name="shield" />
                  <span class="bar">
                    <span [style.scale]="hud().armor / ARMOR + ' 1'"></span>
                  </span>
                </span>
              }
            </div>
          }
          @if (hud().stealth; as stealth) {
            <p
              class="cans"
              role="img"
              [attr.aria-label]="'Canettes : ' + stealth.cans"
            >
              @for (one of "·".repeat(stealth.room); track $index) {
                <app-icon name="can" [class.none]="$index >= stealth.cans" />
              }
            </p>
          }
          @if (!hud().stealth || hud().stealth?.hand === "gun") {
            <p
              class="ammo"
              [class.arrow]="hud().weapon === 'bow'"
              [class.pebble]="hud().weapon === 'sling'"
              [attr.aria-label]="
                held() +
                (hud().drawTime > 0 || hud().melee
                  ? ''
                  : ', ' + hud().ammo + ' balles, réserve ' + hud().spare)
              "
            >
              <span class="name">{{ held() }}</span>
              @if (heat() !== null) {
                <span
                  class="heat"
                  role="meter"
                  aria-label="Chaleur"
                  aria-valuemin="0"
                  aria-valuemax="100"
                  [attr.aria-valuenow]="heat()"
                  [class.hot]="heat() === 100"
                >
                  <span class="bar">
                    <span [style.scale]="(heat() ?? 0) / 100 + ' 1'"></span>
                  </span>
                </span>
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
              @if (!hud().melee) {
                <span class="spare" [class.none]="hud().spare === 0">
                  {{ hud().spare }}
                </span>
              }
            </p>
          }
          @if (swap(); as next) {
            @if (key(); as k) {
              <p class="plate other">
                {{ next }} <b>{{ k.swap }}</b>
              </p>
            }
          }
        </div>
      </div>
    }
  `,
  styleUrl: "./weapon-hud.component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WeaponHudComponent {
  readonly hud = input.required<HudState>();
  /** En balade : rien à compter */
  readonly calm = input(false);
  protected readonly ARMOR = KIT.armor;
  protected readonly heat = computed(() => this.hud().heat ?? null);
  /** Ce qu'il a en main */
  protected readonly held = computed(() => {
    const { sick, weapon, camera } = this.hud();
    return sick
      ? "Mains nues"
      : camera
        ? "Caméra"
        : this.heat() !== null
          ? "Tourelle"
          : WEAPON_NAMES[weapon];
  });
  /** Ce que donnerait la touche d'arme : l'autre, ou la caméra suivante */
  protected readonly swap = computed(() => {
    const { other, camera, stealth } = this.hud();
    // (une canette en main se range : sa touche le dit déjà)
    if (stealth?.hand === "can") {
      return null;
    }
    return (camera?.of ?? 0) > 1
      ? "Caméra suivante"
      : other && WEAPON_NAMES[other];
  });
  /** Au-delà, un nombre au lieu d'une balle dessinée pour chacune */
  protected readonly MANY = 12;
  /** Lettres d'un nom qui tiennent sur une ligne, en haut de l'écran */
  private readonly line = 9;
  protected readonly long = computed(
    () => this.hud().mode !== "virus" && this.hud().rival.length > this.line,
  );
  protected readonly rounds = computed(() => {
    const { ammo, magazine, reloading } = this.hud();
    return Array.from({ length: magazine }, (_, i) => !reloading && i < ammo);
  });
  /** Les touches à rappeler ; au doigt, les boutons suffisent */
  protected readonly key = computed(() => {
    const { device } = this.hud();
    return device === "touch" ? null : KEYS[device];
  });
  protected readonly ALARM = ALARM;
  /** Compte à rebours : le temps affiché est le mien */
  protected readonly timed = computed(
    () => this.hud().mode === "countdown" && this.hud().goal !== null,
  );
  protected readonly horde = computed(
    () => this.hud().mode === "horde" && this.hud().goal !== null,
  );
  /** La protection rapprochée : les scores sont des temps */
  protected readonly escort = computed(() => this.hud().mode === "escort");
  /** Deux camps, un score commun */
  protected readonly us = computed(() => sided(this.hud().mode));
  protected readonly STRIKES = STRIKES;
  protected readonly LETTERS = LETTERS;
  /** Ce qu'il faut atteindre, quand il y a quelque chose à atteindre */
  protected readonly limit = computed(() =>
    this.timed() || this.horde() || this.escort() || this.hud().mode === "virus"
      ? null
      : this.hud().goal,
  );
  protected told({ side, taker }: ZoneState, at: number): string {
    const whose = side === "us" ? "à nous" : side ? "à eux" : "libre";
    const going =
      taker === "us" ? ", on la prend" : taker ? ", ils la prennent" : "";
    return `Zone ${LETTERS[at]} : ${whose}${going}`;
  }
  protected readonly endless = computed(() => this.hud().left === Infinity);
  protected readonly clock = clock;
}
