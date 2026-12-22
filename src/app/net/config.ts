/** Le Worker du jeu : il donne les identifiants du relais (tools/worker) */
export const ICE_URL = "https://mobile-arcade-fps.conard-jason.workers.dev/";

/**
 * Où se trouvent les salons. Pour l'instant, le même Worker lancé sur l'ordinateur
 * (« npm run dev » dans tools/worker) ; un téléphone branché en USB le joint avec
 * « adb reverse tcp:8787 tcp:8787 ».
 */
export const ROOMS_URL = "ws://localhost:8787";

/** À changer dès que les messages changent : deux versions ne se mélangent pas */
export const VERSION = 1;

/** Joueurs et bots dans une partie en ligne */
export const SEATS = 4;
