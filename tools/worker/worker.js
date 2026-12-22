/**
 * FPS Arcade : le Worker Cloudflare du jeu en ligne. Il donne au jeu des
 * identifiants TURN de courte durée ; la clé reste ici, jamais dans le jeu.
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

/** Durée des identifiants (s) : bien plus qu'une partie */
const TTL = 60 * 60;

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
