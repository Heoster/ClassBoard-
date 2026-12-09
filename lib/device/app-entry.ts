/** Runs before the marketing page paints; installed apps enter the board instead. */
export const installedAppEntryScript = `(function(){try{if((window.Capacitor&&window.Capacitor.isNativePlatform&&window.Capacitor.isNativePlatform())||window.matchMedia('(display-mode: standalone)').matches||window.matchMedia('(display-mode: fullscreen)').matches||window.matchMedia('(display-mode: minimal-ui)').matches||window.matchMedia('(display-mode: window-controls-overlay)').matches||window.navigator.standalone){document.documentElement.classList.add('native-entry');window.location.replace('/viewer?local=1')}}catch(e){}})();`;

/** Detect installed mode without requiring it for normal browser/local viewing. */
export function isInstalledApp(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const native = (window as Window & { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.();
    const iosStandalone = (window.navigator as Navigator & { standalone?: boolean }).standalone;
    return Boolean(native || window.matchMedia("(display-mode: standalone)").matches ||
      window.matchMedia("(display-mode: fullscreen)").matches || window.matchMedia("(display-mode: minimal-ui)").matches ||
      window.matchMedia("(display-mode: window-controls-overlay)").matches || iosStandalone);
  } catch { return false; }
}

/** Existing installed apps may still launch the old, bare /viewer URL. */
export function shouldCheckLegacyInstalledEntry(installed: boolean, query: string): boolean {
  return installed && query === "";
}
