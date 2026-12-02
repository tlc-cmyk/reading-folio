export const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function gsapRef() {
  return window.gsap;
}

export async function fontsReady() {
  try {
    if (document.fonts?.ready) await document.fonts.ready;
  } catch {
    /* continue with fallbacks */
  }
}

export function splitChars(lineEl, phrase) {
  lineEl.textContent = "";
  const frag = document.createDocumentFragment();
  for (const ch of phrase) {
    const span = document.createElement("span");
    span.className = "char";
    span.textContent = ch;
    frag.appendChild(span);
  }
  lineEl.appendChild(frag);
}

export function toast(message) {
  document.querySelectorAll(".toast").forEach((n) => n.remove());
  const el = document.createElement("div");
  el.className = "toast";
  el.setAttribute("role", "status");
  el.textContent = message;
  document.body.appendChild(el);
  const gsap = gsapRef();
  if (!gsap || reduced) {
    el.style.opacity = "1";
    el.style.transform = "translateX(-50%)";
    setTimeout(() => el.remove(), 1800);
    return;
  }
  gsap.to(el, { opacity: 1, y: 0, duration: 0.45, ease: "power3.out" });
  gsap.to(el, {
    opacity: 0,
    y: 8,
    duration: 0.4,
    delay: 1.6,
    ease: "power2.in",
    onComplete: () => el.remove(),
  });
}

export function tickNumber(el, fromSec, toSec, formatter) {
  const gsap = gsapRef();
  if (!gsap || reduced) {
    el.textContent = formatter(toSec);
    return;
  }
  const obj = { n: fromSec };
  gsap.to(obj, {
    n: toSec,
    duration: 0.9,
    ease: "power2.out",
    onUpdate: () => {
      el.textContent = formatter(obj.n);
    },
  });
}

export function revealCards(root) {
  const gsap = gsapRef();
  const cards = root.querySelectorAll(".book-card, .add-card, .empty-state, .sheet, .session-item, .detail-hero");
  if (!gsap || reduced || !cards.length) return;
  gsap.fromTo(
    cards,
    { opacity: 0, y: 18 },
    { opacity: 1, y: 0, duration: 0.7, stagger: 0.06, ease: "power3.out" }
  );
}
