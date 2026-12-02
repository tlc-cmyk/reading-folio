import { fontsReady, gsapRef, reduced, splitChars } from "./motion.js";

function setOpenBookPose() {
  const gsap = gsapRef();
  const book = document.querySelector("#book");
  const cover = document.querySelector("#cover");
  const leaf = document.querySelector("#page-leaf");
  const shadow = document.querySelector("#book-shadow");
  const welcome = document.querySelector("#welcome-page");
  const leafInner = document.querySelector(".leaf-inner");
  if (!gsap) return;
  gsap.set(book, { opacity: 1, y: 0, xPercent: 50, rotateX: 6, rotateY: 0 });
  gsap.set(cover, { rotateY: -158 });
  gsap.set(leaf, { rotateY: -152 });
  gsap.set(shadow, { opacity: 1, width: 460, xPercent: -50, left: "50%" });
  gsap.set([welcome, leafInner], { opacity: 1 });
}

function showCopyInstant() {
  document.querySelectorAll(".headline .char, .wordmark, .subcopy").forEach((el) => {
    el.style.opacity = "1";
    el.style.transform = "none";
    el.style.filter = "none";
  });
  const rule = document.querySelector("#gold-rule");
  if (rule) rule.style.transform = "scaleX(1)";
}

export async function playEntrance({ returning = false, onReady }) {
  const gsap = gsapRef();
  const headline = document.querySelector("#headline");
  headline.querySelectorAll(".line").forEach((line) => {
    splitChars(line, line.dataset.phrase || "");
  });

  await fontsReady();

  const skip = document.querySelector("#skip-intro");
  const wordmark = document.querySelector("#wordmark");
  const chars = headline.querySelectorAll(".char");
  const rule = document.querySelector("#gold-rule");
  const sub = document.querySelector("#subcopy");
  const book = document.querySelector("#book");
  const cover = document.querySelector("#cover");
  const leaf = document.querySelector("#page-leaf");
  const shadow = document.querySelector("#book-shadow");
  const welcome = document.querySelector("#welcome-page");
  const leafInner = document.querySelector(".leaf-inner");
  const nameInput = document.querySelector("#reader-name");

  const finish = () => {
    skip.classList.remove("is-on");
    if (nameInput) nameInput.focus({ preventScroll: true });
    onReady?.();
  };

  if (reduced || !gsap) {
    showCopyInstant();
    setOpenBookPose();
    skip.classList.add("is-on");
    finish();
    return;
  }

  gsap.set(wordmark, { opacity: 0, letterSpacing: "1.1em" });
  gsap.set(chars, { opacity: 0, y: 22, filter: "blur(8px)" });
  gsap.set(rule, { scaleX: 0 });
  gsap.set(sub, { opacity: 0, y: 12 });
  gsap.set(book, { opacity: 0, y: 56, xPercent: 0, rotateX: 20, rotateY: -42 });
  gsap.set(cover, { rotateY: 0 });
  gsap.set(leaf, { rotateY: 0 });
  gsap.set(shadow, { opacity: 0, width: 200 });
  gsap.set([welcome, leafInner], { opacity: 0 });

  const tl = gsap.timeline({
    defaults: { ease: "power3.out" },
    onComplete: finish,
  });

  const start = returning ? 0 : 0.15;
  tl.to(skip, { opacity: 1, duration: 0.5, onStart: () => skip.classList.add("is-on") }, 0.8)
    .to(
      wordmark,
      { opacity: 1, letterSpacing: "0.72em", duration: 1.5, ease: "power2.out" },
      start
    )
    .to(
      chars,
      { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.85, stagger: 0.075, ease: "power3.out" },
      start + 0.85
    )
    .to(rule, { scaleX: 1, duration: 0.8, ease: "power2.inOut" }, start + 2.15)
    .to(sub, { opacity: 1, y: 0, duration: 1, ease: "power2.out" }, start + 2.4)
    .to(
      book,
      { opacity: 1, y: 0, rotateX: 18, rotateY: -40, duration: 1.4, ease: "power3.out" },
      start + 2.7
    )
    .to(shadow, { opacity: 0.9, duration: 1.1 }, start + 2.9)
    .addLabel("open", start + 4.05)
    .to(
      book,
      { xPercent: 50, rotateX: 6, rotateY: 0, duration: 2.55, ease: "power2.inOut" },
      "open"
    )
    .to(cover, { rotateY: -158, duration: 2.65, ease: "power2.inOut" }, "open")
    .to(leaf, { rotateY: -152, duration: 2.5, ease: "power2.inOut" }, "open+=0.22")
    .to(shadow, { width: 460, duration: 2.4, ease: "power2.inOut" }, "open")
    .to(leafInner, { opacity: 1, duration: 0.8, ease: "power2.out" }, "open+=1.55")
    .to(welcome, { opacity: 1, duration: 0.9, ease: "power2.out" }, "open+=1.85");

  const skipNow = () => {
    skip.removeEventListener("click", skipNow);
    tl.progress(1);
  };
  skip.addEventListener("click", skipNow, { once: true });
  return tl;
}

export function hideEntrance() {
  const entrance = document.querySelector("#entrance");
  const gsap = gsapRef();
  return new Promise((resolve) => {
    if (reduced || !gsap) {
      entrance.classList.add("is-hidden");
      entrance.hidden = true;
      resolve();
      return;
    }
    gsap.to(entrance, {
      opacity: 0,
      y: -12,
      duration: 0.75,
      ease: "power2.inOut",
      onComplete: () => {
        entrance.classList.add("is-hidden");
        entrance.hidden = true;
        entrance.style.opacity = "";
        entrance.style.transform = "";
        resolve();
      },
    });
  });
}

export function showEntrance() {
  const entrance = document.querySelector("#entrance");
  entrance.hidden = false;
  entrance.classList.remove("is-hidden");
  entrance.style.opacity = "1";
  entrance.style.transform = "none";
}
