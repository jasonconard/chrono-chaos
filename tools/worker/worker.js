import { DurableObject } from "cloudflare:workers";

/**
 * FPS Arcade : le Worker Cloudflare du jeu en ligne.
 * - GET /             des identifiants TURN de courte durée ; la clé reste ici
 * - GET /salon/CODE   un WebSocket : présente les joueurs les uns aux autres, le
 *                     temps qu'ils se connectent en direct (?role=hote ou invite)
 *
 * Réglages du Worker (Settings > Variables and Secrets), tous deux de type Secret :
 * - TURN_KEY_ID        l'identifiant de la clé (Realtime > TURN Server)
 * - TURN_KEY_API_TOKEN le secret de la clé, montré une seule fois à sa création
 */

/** Les pages du jeu qui ont le droit de demander, en plus des adresses locales */
const ALLOWED_ORIGINS = ["https://jasonconard.github.io"];
/** localhost sert aussi à l'app Android ; les autres, aux essais sur le Wi-Fi */
const LOCAL =
  /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?$/;

/** Durée des identifiants (s) : à leur fin, Cloudflare coupe la liaison ; une soirée entière */
const TTL = 12 * 60 * 60;

const allowed = (origin) =>
  origin !== null && (ALLOWED_ORIGINS.includes(origin) || LOCAL.test(origin));

function reply(body, status, origin) {
  const headers = {
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
    Vary: "Origin",
  };
  if (origin) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Access-Control-Allow-Methods"] = "GET, OPTIONS";
  }
  return new Response(body && JSON.stringify(body), { status, headers });
}

const CODE = /^\/salon\/([A-HJ-NP-Z2-9]{5})$/;
/** Invités au plus, et taille d'un message (octets) */
const GUESTS = 3;
const LONGEST = 20000;
/** Un salon oublié se ferme (ms) */
const FORGET = 60 * 60 * 1000;

/** Raisons de fermeture, lues par src/app/net/signal.ts */
const TAKEN = 4001;
const FULL = 4003;
const NOBODY = 4004;
const HOST_GONE = 4010;

/**
 * Un salon. L'hôte parle à un invité précis ({ to, data }), un invité ne parle qu'à
 * l'hôte ({ data }). Le contenu n'est pas lu.
 */
export class Room extends DurableObject {
  async fetch(request) {
    const { 0: client, 1: server } = new WebSocketPair();
    const isHost = new URL(request.url).searchParams.get("role") === "hote";
    const [host] = this.ctx.getWebSockets("hote");
    const guests = this.ctx.getWebSockets("invite");
    const refusal = isHost
      ? host && TAKEN
      : (!host && NOBODY) || (guests.length >= GUESTS && FULL);
    if (refusal) {
      server.accept();
      server.close(refusal);
      return new Response(null, { status: 101, webSocket: client });
    }
    const id = isHost ? "hote" : crypto.randomUUID();
    this.ctx.acceptWebSocket(server, [isHost ? "hote" : "invite", id]);
    server.serializeAttachment({ id, isHost });
    if (isHost) {
      await this.ctx.storage.setAlarm(Date.now() + FORGET);
    } else {
      host.send(JSON.stringify({ join: id }));
    }
    server.send(JSON.stringify({ open: true }));
    return new Response(null, { status: 101, webSocket: client });
  }

  webSocketMessage(socket, text) {
    if (typeof text !== "string" || text.length > LONGEST) {
      return;
    }
    let message;
    try {
      message = JSON.parse(text);
    } catch {
      return;
    }
    const { id, isHost } = socket.deserializeAttachment();
    const [target] = isHost
      ? this.ctx.getWebSockets(String(message?.to))
      : this.ctx.getWebSockets("hote");
    if (target && target !== socket) {
      const data = message?.data;
      target.send(JSON.stringify(isHost ? { data } : { from: id, data }));
    }
  }

  webSocketClose(socket) {
    this.leave(socket);
  }

  webSocketError(socket) {
    this.leave(socket);
  }

  alarm() {
    this.closeAll();
  }

  leave(socket) {
    const { id, isHost } = socket.deserializeAttachment();
    if (isHost) {
      this.closeAll();
      return;
    }
    const [host] = this.ctx.getWebSockets("hote");
    host?.send(JSON.stringify({ leave: id }));
  }

  closeAll() {
    for (const socket of this.ctx.getWebSockets()) {
      socket.close(HOST_GONE);
    }
  }
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin");
    if (!allowed(origin)) {
      return reply({ error: "origin" }, 403, null);
    }
    if (request.method === "OPTIONS") {
      return reply(null, 204, origin);
    }
    if (request.method !== "GET") {
      return reply({ error: "method" }, 405, origin);
    }
    const from = request.headers.get("CF-Connecting-IP") ?? "local";
    if (env.LIMIT && !(await env.LIMIT.limit({ key: from })).success) {
      return reply({ error: "limit" }, 429, origin);
    }
    const { pathname } = new URL(request.url);
    if (pathname !== "/") {
      const [, code] = CODE.exec(pathname) ?? [];
      if (!code || request.headers.get("Upgrade") !== "websocket") {
        return reply({ error: "path" }, 404, origin);
      }
      return env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(request);
    }
    // (une espace ou un retour à la ligne collés avec les valeurs : ignorés)
    const id = String(env.TURN_KEY_ID ?? "").trim();
    const token = String(env.TURN_KEY_API_TOKEN ?? "").trim();
    if (!id || !token) {
      return reply({ error: "settings" }, 500, origin);
    }
    const answer = await fetch(
      `https://rtc.live.cloudflare.com/v1/turn/keys/${id}/credentials/generate-ice-servers`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ ttl: TTL }),
      },
    );
    if (!answer.ok) {
      return reply({ error: "turn", status: answer.status }, 502, origin);
    }
    const { iceServers } = await answer.json();
    return reply({ iceServers }, 200, origin);
  },
};
