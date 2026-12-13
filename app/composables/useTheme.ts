import type { Theme } from "~/types";

/** Light/dark theme, applied as data-theme on <html> and remembered per browser. */
export function useTheme() {
  const theme = useThemeState();

  function applyTheme(value: Theme) {
    document.documentElement.dataset.theme = value;
    writeItem(storageKeys.theme, value);
  }

  function toggleTheme() {
    const next: Theme = theme.value === "light" ? "dark" : "light";
    const switchTheme = () => {
      theme.value = next;
      applyTheme(next);
      return nextTick();
    };

    // Cross-fade between themes where the browser supports view transitions.
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduceMotion && typeof document.startViewTransition === "function") {
      document.startViewTransition(switchTheme);
    } else {
      switchTheme();
    }
  }

  return { theme, applyTheme, toggleTheme };
}
