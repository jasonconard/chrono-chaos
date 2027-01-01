/** Le Worker du jeu (tools/worker) : identifiants du relais, et salons */
export const ICE_URL = "https://mobile-arcade-fps.conard-jason.workers.dev/";

/** Pour essayer le Worker sur l'ordinateur (npm run dev) : "ws://localhost:8787" */
export const ROOMS_URL = "wss://mobile-arcade-fps.conard-jason.workers.dev";

/** À changer dès que les messages changent : deux versions ne se mélangent pas */
export const VERSION = 86;

/** Joueurs reliés, hôte compris ; les bots prennent le reste */
export const PLAYERS = 4;

/** Joueurs et bots dans une partie en ligne */
export const SEATS = 8;
