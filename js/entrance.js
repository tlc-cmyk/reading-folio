import { fontsReady, gsapRef, reduced, splitChars } from "./motion.js";

function showFlipHint(text) {
  const hint = document.querySelector("#flip-hint");
  if (!hint) return;
  if (!text) {
    hint.classList.remove("is-on");
    hint.textContent = "";
    return;
  }
  hint.textContent = text;
  hint.classList.add("is-on");
}

function markBookClosed(book) {
  book.classList.add("is-closed");
  book.classList.remove("is-open");
  book.setAttribute("role", "button");
  book.setAttribute("aria-label", "按住封面翻開這本書");
  book.removeAttribute("aria-hidden");
}

function markBookOpen(book) {
  book.classList.remove("is-closed");
  book.classList.add("is-open");
  book.setAttribute("role", "group");
  book.setAttribute("aria-label", "一本打開了的書，可按頁角翻頁");
  book.removeAttribute("aria-hidden");
}

function resetTurnLeaf(gsap) {
  const turnLeaf = document.querySelector("#turn-leaf");
  if (!turnLeaf) return;
  turnLeaf.classList.remove("is-turned");
  if (gsap) gsap.set(turnLeaf, { rotateY: 0, opacity: 0 });
}

function openShadowWidth() {
  const book = document.querySelector("#book");
  const width = book?.getBoundingClientRect().width;
  return Math.round((width || 280) * 2.2);
}

function openBookShift() {
  // On a narrow phone the open spread is slightly wider than the viewport
  // after perspective. Nudge the book left so the right page-curl stays on screen.
  return window.innerWidth <= 600 ? -16 : 0;
}

function setOpenBookPose() {
  const gsap = gsapRef();
  const book = document.querySelector("#book");
  const cover = document.querySelector("#cover");
  const leaf = document.querySelector("#page-leaf");
  const shadow = document.querySelector("#book-shadow");
  const welcome = document.querySelector("#welcome-page");
  const leafInner = document.querySelector(".leaf-inner");
  if (!gsap) return;
  gsap.set(book, { opacity: 1, y: 0, x: openBookShift(), xPercent: 50, rotateX: 6, rotateY: 0 });
  gsap.set(cover, { rotateY: -158 });
  gsap.set(leaf, { rotateY: -152 });
  gsap.set(shadow, { opacity: 1, width: openShadowWidth(), xPercent: -50, left: "50%" });
  gsap.set([welcome, leafInner], { opacity: 1 });
  markBookOpen(book);
  resetTurnLeaf(gsap);
  showFlipHint("按住右下頁角，翻一翻");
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

let detachBookFlip = null;

function attachBookFlip({ gsap, tl, book, cover, leaf, shadow, welcome, leafInner, finish }) {
  detachBookFlip?.();

  const turnLeaf = document.querySelector("#turn-leaf");
  const curl = document.querySelector("#page-curl");
  const skip = document.querySelector("#skip-intro");

  let opened = book.classList.contains("is-open");
  let turned = false;
  let busy = false;
  let userTookOver = false;
  let press = null;
  const cleanups = [];

  const on = (el, ev, fn, opts) => {
    if (!el) return;
    el.addEventListener(ev, fn, opts);
    cleanups.push(() => el.removeEventListener(ev, fn, opts));
  };

  const afterOpen = () => {
    opened = true;
    busy = false;
    markBookOpen(book);
    showFlipHint("按住右下頁角，翻一翻");
    finish?.();
  };

  const openFromCurrent = () => {
    if (opened || busy) return;
    busy = true;
    userTookOver = true;
    tl?.pause();
    skip?.classList.remove("is-on");
    if (!gsap) {
      setOpenBookPose();
      afterOpen();
      return;
    }
    gsap.to(book, { x: openBookShift(), xPercent: 50, rotateX: 6, rotateY: 0, duration: 1.8, ease: "power2.inOut" });
    gsap.to(shadow, { width: openShadowWidth(), xPercent: -50, left: "50%", opacity: 1, duration: 1.8, ease: "power2.inOut" });
    gsap.to(cover, { rotateY: -158, duration: 1.9, ease: "power2.inOut" });
    gsap.to(leaf, { rotateY: -152, duration: 1.8, ease: "power2.inOut", delay: 0.12 });
    gsap.to(leafInner, { opacity: 1, duration: 0.7, ease: "power2.out", delay: 0.9 });
    gsap.to(welcome, {
      opacity: 1,
      duration: 0.8,
      ease: "power2.out",
      delay: 1.1,
      onComplete: afterOpen,
    });
  };

  const flipTo = (forward) => {
    if (!turnLeaf || busy) return;
    if (forward === turned) {
      if (!forward && gsap) gsap.set(turnLeaf, { opacity: 0, rotateY: 0 });
      return;
    }
    if (!gsap) {
      turned = forward;
      turnLeaf.classList.toggle("is-turned", forward);
      turnLeaf.style.opacity = forward ? "1" : "0";
      turnLeaf.style.transform = forward ? "rotateY(-156deg)" : "rotateY(0deg)";
      showFlipHint(forward ? "撳左邊書頁，可以翻返去" : "按住右下頁角，翻一翻");
      return;
    }
    busy = true;
    gsap.set(turnLeaf, { opacity: 1 });
    gsap.to(turnLeaf, {
      rotateY: forward ? -156 : 0,
      duration: 1.15,
      ease: "power2.inOut",
      onComplete: () => {
        turned = forward;
        turnLeaf.classList.toggle("is-turned", forward);
        if (!forward) gsap.set(turnLeaf, { opacity: 0, rotateY: 0 });
        showFlipHint(forward ? "撳左邊書頁，可以翻返去" : "按住右下頁角，翻一翻");
        busy = false;
      },
    });
  };

  const isIgnoredTarget = (target) => {
    if (target.closest("#page-curl") || target.closest("#cover") || target.closest("#turn-leaf")) {
      return false;
    }
    return Boolean(target.closest("input, button, textarea, select, label, a, form, .skip-btn"));
  };

  const releasePress = () => {
    if (!press) return;
    try {
      press.el.releasePointerCapture?.(press.id);
    } catch {
      /* already released */
    }
  };

  const pointerUp = (e) => {
    if (!press) return;
    const { kind, startX } = press;
    releasePress();
    press = null;

    if (!opened) {
      if (kind === "cover") openFromCurrent();
      return;
    }
    if (!turnLeaf) return;

    const drag = startX - (e.clientX ?? startX);
    if (kind === "curl") {
      if (drag < -28) flipTo(false);
      else flipTo(true);
    } else if (kind === "back") {
      if (drag > 28) flipTo(true);
      else flipTo(false);
    }
  };

  const pointerMove = (e) => {
    if (!press || !gsap || !opened || !turnLeaf) return;
    const drag = press.startX - e.clientX;
    if (press.kind === "curl") {
      const angle = Math.max(-150, Math.min(-8, -8 - drag * 0.55));
      gsap.set(turnLeaf, { opacity: 1, rotateY: angle });
    } else if (press.kind === "back") {
      const angle = Math.min(-8, Math.max(-156, -156 - drag * 0.55));
      gsap.set(turnLeaf, { rotateY: angle });
    }
  };

  const pointerDown = (e) => {
    if (e.button != null && e.button !== 0) return;
    if (isIgnoredTarget(e.target)) return;

    const onCover =
      Boolean(e.target.closest("#cover")) ||
      (book.classList.contains("is-closed") && Boolean(e.target.closest("#book")));
    const onCurl = Boolean(e.target.closest("#page-curl"));
    const onTurned = Boolean(e.target.closest("#turn-leaf.is-turned"));

    if (!opened && onCover) {
      const opacity = gsap ? Number(gsap.getProperty(book, "opacity")) : 1;
      if (opacity < 0.6) return;
      e.preventDefault();
      press = { kind: "cover", id: e.pointerId, el: book, startX: e.clientX };
      book.setPointerCapture?.(e.pointerId);
      if (gsap && !busy) {
        tl?.pause();
        userTookOver = true;
        gsap.to(cover, { rotateY: "-=16", duration: 0.28, ease: "power2.out" });
      }
      return;
    }

    if (opened && !busy && onCurl) {
      e.preventDefault();
      press = { kind: "curl", id: e.pointerId, el: curl, startX: e.clientX };
      curl.setPointerCapture?.(e.pointerId);
      if (gsap && !turned) gsap.set(turnLeaf, { opacity: 1, rotateY: -10 });
      return;
    }

    if (opened && !busy && onTurned && turned) {
      e.preventDefault();
      press = { kind: "back", id: e.pointerId, el: turnLeaf, startX: e.clientX };
      turnLeaf.setPointerCapture?.(e.pointerId);
      if (gsap) gsap.to(turnLeaf, { rotateY: -140, duration: 0.2, ease: "power2.out" });
    }
  };

  on(book, "pointerdown", pointerDown);
  on(window, "pointermove", pointerMove);
  on(window, "pointerup", pointerUp);
  on(window, "pointercancel", pointerUp);

  if (tl) {
    const prior = tl.eventCallback("onComplete");
    tl.eventCallback("onComplete", () => {
      if (!userTookOver && !opened) {
        opened = true;
        markBookOpen(book);
        showFlipHint("按住右下頁角，翻一翻");
      }
      prior?.();
    });
  } else if (opened) {
    showFlipHint("按住右下頁角，翻一翻");
  }

  detachBookFlip = () => {
    cleanups.forEach((fn) => fn());
    releasePress();
    press = null;
    detachBookFlip = null;
  };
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
    attachBookFlip({ gsap, tl: null, book, cover, leaf, shadow, welcome, leafInner, finish });
    finish();
    return;
  }

  markBookClosed(book);
  resetTurnLeaf(gsap);
  showFlipHint("");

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
    .add(() => showFlipHint("按住封面，翻開這一頁"), start + 3.3)
    .addLabel("open", start + 4.05)
    .to(
      book,
      { x: openBookShift(), xPercent: 50, rotateX: 6, rotateY: 0, duration: 2.55, ease: "power2.inOut" },
      "open"
    )
    .to(cover, { rotateY: -158, duration: 2.65, ease: "power2.inOut" }, "open")
    .to(leaf, { rotateY: -152, duration: 2.5, ease: "power2.inOut" }, "open+=0.22")
    .to(shadow, { width: openShadowWidth(), duration: 2.4, ease: "power2.inOut" }, "open")
    .to(leafInner, { opacity: 1, duration: 0.8, ease: "power2.out" }, "open+=1.55")
    .to(welcome, { opacity: 1, duration: 0.9, ease: "power2.out" }, "open+=1.85");

  attachBookFlip({ gsap, tl, book, cover, leaf, shadow, welcome, leafInner, finish });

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
  showFlipHint("");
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
