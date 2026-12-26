/** Un iPhone ou un iPad (qui se présente comme un Mac, mais avec un écran tactile) */
export const isIos = (): boolean =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
