import { flushSync } from "react-dom";

// Снимки предыдущего и нового экрана делает браузер. Не держим два живых ПК.
let transition: ViewTransition | undefined;
export function move(action: () => void, back = false) {
  const root = document.documentElement;
  if (
    !document.startViewTransition ||
    root.dataset.motion === "off" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    document.hidden
  ) {
    action();
    return;
  }
  if (transition) {
    transition.skipTransition();
    action();
    return;
  }
  root.dataset.direction = back ? "back" : "forward";
  const current = document.startViewTransition(() => flushSync(action));
  transition = current;
  void current.ready.catch(() => {});
  void current.finished.finally(() => {
    if (transition === current) transition = undefined;
    delete root.dataset.direction;
  });
}
