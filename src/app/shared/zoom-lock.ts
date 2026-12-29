const PINCHES = ["gesturestart", "gesturechange"] as const;

/**
 * Safari ignore exprès `user-scalable=no` : sur iPhone et iPad, on refuse le pincement
 * lui-même. Ces deux événements n'existent que chez lui. Le double appui, lui, est arrêté
 * par `touch-action` (`styles.scss`).
 */
export function lockZoom(): () => void {
  const refuse = (event: Event) => event.preventDefault();
  for (const name of PINCHES) {
    document.addEventListener(name, refuse, { passive: false });
  }
  return () => {
    for (const name of PINCHES) {
      document.removeEventListener(name, refuse);
    }
  };
}
