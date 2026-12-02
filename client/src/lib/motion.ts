/** Motion helpers. Everything here respects the device's "reduce motion" setting. */

export const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

const COLOURS = ["#d23a24", "#f2b705", "#1f7a4a", "#ff6a4d", "#f5c23a", "#5fd39a"];

/** A short confetti burst (about 1.5 s), e.g. when you finish a phase or a study video. */
export function celebrate(message?: string) {
  if (typeof document === "undefined") return;
  if (message) toast(message);
  if (reducedMotion()) return;
  const layer = document.createElement("div");
  layer.className = "confetti";
  layer.setAttribute("aria-hidden", "true");
  for (let i = 0; i < 36; i++) {
    const p = document.createElement("i");
    p.style.setProperty("--x", `${(Math.random() - 0.5) * 70}vw`);
    p.style.setProperty("--y", `${40 + Math.random() * 55}vh`);
    p.style.setProperty("--r", `${(Math.random() - 0.5) * 900}deg`);
    p.style.setProperty("--d", `${(Math.random() * 0.25).toFixed(2)}s`);
    p.style.background = COLOURS[i % COLOURS.length];
    if (i % 3 === 0) p.style.borderRadius = "50%";
    layer.appendChild(p);
  }
  document.body.appendChild(layer);
  setTimeout(() => layer.remove(), 1900);
}

/** A small message that slides up at the bottom of the screen for a few seconds. */
export function toast(text: string) {
  const t = document.createElement("div");
  t.className = "hubtoast";
  t.setAttribute("role", "status");
  t.textContent = text;
  document.body.appendChild(t);
  setTimeout(() => t.classList.add("out"), 2600);
  setTimeout(() => t.remove(), 3100);
}
