import { COVERS, coverColor, loadState, saveState, uid } from "./storage.js";
import {
  bookTotalSec,
  escapeHtml,
  formatDateTime,
  formatDuration,
  formatTimer,
  fromDatetimeLocal,
  grandTotalSec,
  lastSessionAt,
  toDatetimeLocal,
  todayTotalSec,
} from "./format.js";
import { gsapRef, reduced, revealCards, tickNumber, toast } from "./motion.js";

let state = loadState();
let view = { name: "shelf", bookId: null };
let tickHandle = 0;
let lastGrand = 0;
let onReplayIntro = () => {};

export function getState() {
  return state;
}

function persist() {
  saveState(state);
}

function $(sel, root = document) {
  return root.querySelector(sel);
}

export function initJournal(hooks = {}) {
  onReplayIntro = hooks.onReplayIntro || (() => {});
  $("#add-book-btn").addEventListener("click", () => openBookModal());
  $("#replay-intro").addEventListener("click", () => onReplayIntro());
  $("#journal-view").addEventListener("click", onViewClick);
  $("#journal-view").addEventListener("submit", onViewSubmit);
  renderChrome();
  renderView();
  startTicker();
}

export function setProfileName(name) {
  state.profile.name = String(name || "").trim();
  state.profile.hasSeenIntro = true;
  persist();
  renderChrome();
}

export function markIntroSeen() {
  state.profile.hasSeenIntro = true;
  persist();
}

export function showJournal() {
  const journal = $("#journal");
  journal.hidden = false;
  journal.classList.remove("is-hidden");
  renderChrome();
  renderView();
  const gsap = gsapRef();
  if (gsap && !reduced) {
    gsap.fromTo(
      journal,
      { opacity: 0, y: 16 },
      { opacity: 1, y: 0, duration: 0.85, ease: "power3.out" }
    );
  }
}

export function hideJournal() {
  const journal = $("#journal");
  journal.hidden = true;
  journal.classList.add("is-hidden");
}

function renderChrome() {
  const name = state.profile.name;
  $("#greeting").textContent = name ? `你好，${name}` : "歡迎嚟到一生一存摺";
  const total = grandTotalSec(state.books);
  const el = $("#grand-total");
  if (lastGrand !== total && lastGrand > 0 && total > lastGrand) {
    tickNumber(el, lastGrand, total, formatDuration);
  } else {
    el.textContent = total === 0 ? "尚未開始" : formatDuration(total);
  }
  lastGrand = total;
}

function renderView() {
  const root = $("#journal-view");
  if (view.name === "book") {
    const book = state.books.find((b) => b.id === view.bookId);
    if (!book) {
      view = { name: "shelf", bookId: null };
    } else {
      root.innerHTML = renderBookDetail(book);
      revealCards(root);
      return;
    }
  }
  root.innerHTML = renderShelf();
  revealCards(root);
}

function renderShelf() {
  const today = todayTotalSec(state.books);
  const todayLine =
    today > 0 ? `<p class="today-note">今日已讀 ${escapeHtml(formatDuration(today))}</p>` : `<p class="today-note"></p>`;

  if (!state.books.length) {
    return `
      <div class="empty-state">
        <div class="empty-book" aria-hidden="true"></div>
        <h2>書架仲係空嘅</h2>
        <p>加第一本書，開始記低閱讀光陰。</p>
        <button type="button" class="btn-ink" data-action="add-book">加本書</button>
      </div>`;
  }

  const cards = state.books
    .slice()
    .sort((a, b) => (lastSessionAt(b) || b.createdAt) - (lastSessionAt(a) || a.createdAt))
    .map(bookCard)
    .join("");

  return `
    <div class="shelf-head">
      <h2>我的書架</h2>
      ${todayLine}
    </div>
    <div class="book-grid">
      ${cards}
      <button type="button" class="add-card" data-action="add-book">
        <span class="plus">＋</span>
        <p>加本書</p>
      </button>
    </div>`;
}

function bookCard(book) {
  const last = lastSessionAt(book);
  const lastLine = last ? `最近一次　${formatDateTime(last)}` : "尚未開始閱讀";
  const live = state.timer?.bookId === book.id && state.timer.running
    ? `<span class="live-dot"></span>正在閱讀`
    : lastLine;
  return `
    <button type="button" class="book-card" data-action="open-book" data-id="${escapeHtml(book.id)}" style="--cover:${coverColor(book.cover)}">
      <p class="book-card-kicker">${book.sessions.length ? `${book.sessions.length} 次記錄` : "新書"}</p>
      <h3>${escapeHtml(book.title)}</h3>
      <p class="author">${book.author ? escapeHtml(book.author) : "作者未填"}</p>
      <p class="hours">${escapeHtml(formatDuration(bookTotalSec(book)))}</p>
      <p class="meta">${live}</p>
    </button>`;
}

function renderBookDetail(book) {
  const timer = state.timer && state.timer.bookId === book.id ? state.timer : null;
  const elapsed = timerMs(timer);
  const running = Boolean(timer?.running);
  const sessions = (book.sessions || [])
    .slice()
    .sort((a, b) => b.at - a.at)
    .map(
      (s) => `
      <li class="session-item">
        <div>
          <p class="session-when">${escapeHtml(formatDateTime(s.at))}</p>
          <p class="session-dur">${escapeHtml(formatDuration(s.durationSec))}</p>
          ${s.note ? `<p class="session-note">${escapeHtml(s.note)}</p>` : ""}
        </div>
        <div class="session-tools">
          <button type="button" class="icon-btn" data-action="edit-session" data-sid="${escapeHtml(s.id)}">修改</button>
          <button type="button" class="icon-btn" data-action="delete-session" data-sid="${escapeHtml(s.id)}">刪除</button>
        </div>
      </li>`
    )
    .join("");

  return `
    <button type="button" class="detail-back" data-action="back">← 返回書架</button>
    <div class="detail-hero">
      <div class="detail-cover" style="--cover:${coverColor(book.cover)};background:var(--cover)">
        <span>${escapeHtml(book.title)}</span>
      </div>
      <div>
        <h2>${escapeHtml(book.title)}</h2>
        <p class="author">${book.author ? escapeHtml(book.author) : "作者未填"}</p>
        <p class="detail-total" id="book-total">${escapeHtml(formatDuration(bookTotalSec(book)))}</p>
        <div class="detail-actions">
          <button type="button" class="btn-ghost" data-action="edit-book">修改資料</button>
          <button type="button" class="btn-ghost btn-danger" data-action="delete-book">刪除呢本書</button>
        </div>
      </div>
    </div>
    <div class="panels">
      <section class="sheet">
        <h3>${running ? '<span class="live-dot"></span>正在計時' : "計時閱讀"}</h3>
        <div class="timer-face ${running ? "is-running" : ""}" id="timer-face">${formatTimer(elapsed)}</div>
        <div class="timer-controls">
          ${
            running
              ? `<button type="button" class="btn-ghost" data-action="pause-timer">暫停</button>
                 <button type="button" class="btn-ink btn-ink-sm" data-action="finish-timer">完成並記下</button>`
              : elapsed > 0
                ? `<button type="button" class="btn-ink btn-ink-sm" data-action="start-timer">繼續計時</button>
                   <button type="button" class="btn-ghost" data-action="reset-timer">清除計時</button>
                   <button type="button" class="btn-ink btn-ink-sm" data-action="finish-timer">完成並記下</button>`
                : `<button type="button" class="btn-ink btn-ink-sm" data-action="start-timer">開始閱讀</button>`
          }
        </div>
      </section>
      <section class="sheet">
        <h3>手動登記</h3>
        <form data-form="manual">
          <div class="duration-row">
            <div class="field">
              <label for="manual-h">小時</label>
              <input id="manual-h" name="hours" type="number" min="0" max="24" step="1" value="0" />
            </div>
            <div class="field">
              <label for="manual-m">分鐘</label>
              <input id="manual-m" name="minutes" type="number" min="0" max="59" step="1" value="25" />
            </div>
          </div>
          <div class="chips">
            <button type="button" class="chip" data-action="chip" data-min="15">15 分鐘</button>
            <button type="button" class="chip" data-action="chip" data-min="25">25 分鐘</button>
            <button type="button" class="chip" data-action="chip" data-min="45">45 分鐘</button>
            <button type="button" class="chip" data-action="chip" data-min="60">1 小時</button>
          </div>
          <div class="field">
            <label for="manual-at">日期同時間</label>
            <input id="manual-at" name="at" type="datetime-local" value="${toDatetimeLocal(Date.now())}" />
          </div>
          <div class="field">
            <label for="manual-note">備註／感想</label>
            <textarea id="manual-note" name="note" maxlength="2000" placeholder="隨手寫低都得。"></textarea>
          </div>
          <div class="form-actions">
            <button type="submit" class="btn-ink btn-ink-sm">記低呢次</button>
          </div>
        </form>
      </section>
    </div>
    <section class="sheet">
      <h3>閱讀記錄</h3>
      ${
        sessions
          ? `<ul class="session-list">${sessions}</ul>`
          : `<p class="empty-sessions">未有記錄。用左邊計時，或者右邊手動登記，就可以開始累積時數。</p>`
      }
    </section>`;
}

function timerMs(timer) {
  if (!timer) return 0;
  const live = timer.running ? Date.now() - timer.startedAt : 0;
  return timer.accumulatedMs + live;
}

function startTicker() {
  if (tickHandle) cancelAnimationFrame(tickHandle);
  const loop = () => {
    const face = $("#timer-face");
    if (face && state.timer && state.timer.bookId === view.bookId) {
      face.textContent = formatTimer(timerMs(state.timer));
    }
    if (state.timer?.running) {
      const cardMeta = document.querySelector(`.book-card[data-id="${state.timer.bookId}"] .meta`);
      if (cardMeta) cardMeta.innerHTML = `<span class="live-dot"></span>正在閱讀`;
    }
    tickHandle = requestAnimationFrame(loop);
  };
  tickHandle = requestAnimationFrame(loop);
}

function onViewClick(e) {
  const btn = e.target.closest("[data-action]");
  if (!btn) return;
  const action = btn.dataset.action;
  const book = state.books.find((b) => b.id === view.bookId);
  if (action === "add-book") openBookModal();
  if (action === "open-book") openBook(btn.dataset.id);
  if (action === "back") goShelf();
  if (action === "edit-book" && book) openBookModal(book);
  if (action === "delete-book" && book) confirmDeleteBook(book);
  if (action === "start-timer" && book) startTimer(book.id);
  if (action === "pause-timer") pauseTimer();
  if (action === "reset-timer") resetTimer();
  if (action === "finish-timer" && book) finishTimer(book);
  if (action === "chip") {
    const min = Number(btn.dataset.min) || 0;
    const form = btn.closest("form");
    if (form) {
      form.hours.value = Math.floor(min / 60);
      form.minutes.value = min % 60;
    }
  }
  if (action === "edit-session" && book) {
    const sess = book.sessions.find((s) => s.id === btn.dataset.sid);
    if (sess) openSessionModal(book, sess);
  }
  if (action === "delete-session" && book) confirmDeleteSession(book, btn.dataset.sid);
}

function onViewSubmit(e) {
  const form = e.target.closest("form[data-form=manual]");
  if (!form) return;
  e.preventDefault();
  const book = state.books.find((b) => b.id === view.bookId);
  if (!book) return;
  const hours = Math.max(0, Number(form.hours.value) || 0);
  const minutes = Math.max(0, Number(form.minutes.value) || 0);
  const durationSec = hours * 3600 + minutes * 60;
  if (durationSec <= 0) {
    toast("請先填寫閱讀時數。");
    return;
  }
  addSession(book, {
    at: fromDatetimeLocal(form.at.value),
    durationSec,
    note: form.note.value.trim(),
  });
  form.reset();
  form.minutes.value = "25";
  form.at.value = toDatetimeLocal(Date.now());
}

function openBook(id) {
  view = { name: "book", bookId: id };
  renderView();
  window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
}

function goShelf() {
  view = { name: "shelf", bookId: null };
  renderChrome();
  renderView();
  window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
}

function startTimer(bookId) {
  if (state.timer && state.timer.bookId !== bookId && timerMs(state.timer) > 0) {
    toast("另一本書仲有未記下嘅計時，請先完成或者清除。");
    return;
  }
  if (state.timer && state.timer.bookId === bookId) {
    if (!state.timer.running) {
      state.timer.running = true;
      state.timer.startedAt = Date.now();
    }
  } else {
    state.timer = { bookId, running: true, startedAt: Date.now(), accumulatedMs: 0 };
  }
  persist();
  renderChrome();
  renderView();
  toast("開始計時。慢慢讀就得。");
}

function pauseTimer() {
  if (!state.timer?.running) return;
  state.timer.accumulatedMs = timerMs(state.timer);
  state.timer.running = false;
  state.timer.startedAt = Date.now();
  persist();
  renderView();
  toast("已暫停。");
}

function resetTimer() {
  state.timer = null;
  persist();
  renderView();
}

function finishTimer(book) {
  if (state.timer?.running) {
    state.timer.accumulatedMs = timerMs(state.timer);
    state.timer.running = false;
  }
  const ms = state.timer?.bookId === book.id ? state.timer.accumulatedMs : 0;
  const durationSec = Math.round(ms / 1000);
  if (durationSec < 5) {
    toast("計時未滿 5 秒，再讀一阵或者改用手動登記啦。");
    renderView();
    return;
  }
  openFinishModal(book, durationSec);
}

function addSession(book, { at, durationSec, note, id }) {
  const prev = bookTotalSec(book);
  if (id) {
    const sess = book.sessions.find((s) => s.id === id);
    if (!sess) return;
    sess.at = at;
    sess.durationSec = durationSec;
    sess.note = note;
  } else {
    book.sessions.push({ id: uid(), at, durationSec, note });
  }
  persist();
  renderChrome();
  renderView();
  const totalEl = $("#book-total");
  if (totalEl) tickNumber(totalEl, prev, bookTotalSec(book), formatDuration);
  toast(id ? "已更新呢次記錄。" : "已記低呢次閱讀。");
  requestAnimationFrame(() => {
    document.querySelector(".session-item")?.scrollIntoView({
      behavior: reduced ? "auto" : "smooth",
      block: "nearest",
    });
  });
}

function openBookModal(book) {
  const isEdit = Boolean(book);
  const selected = book?.cover || "forest";
  const swatches = COVERS.map(
    (c) =>
      `<button type="button" class="swatch ${c.id === selected ? "is-on" : ""}" data-cover="${c.id}" title="${escapeHtml(c.label)}" style="background:${c.value}" aria-label="${escapeHtml(c.label)}"></button>`
  ).join("");
  showModal(`
    <h2>${isEdit ? "修改書本資料" : "加一本新書"}</h2>
    <form data-form="book">
      <input type="hidden" name="cover" value="${escapeHtml(selected)}" />
      <div class="field">
        <label for="book-title">書名</label>
        <input id="book-title" name="title" type="text" required maxlength="80" value="${escapeHtml(book?.title || "")}" placeholder="例如：百年孤獨" />
      </div>
      <div class="field">
        <label for="book-author">作者（可選）</label>
        <input id="book-author" name="author" type="text" maxlength="80" value="${escapeHtml(book?.author || "")}" placeholder="例如：加西亞·馬爾克斯" />
      </div>
      <div class="field">
        <label>封面顏色</label>
        <div class="swatches">${swatches}</div>
      </div>
      <div class="form-actions">
        <button type="button" class="btn-ghost" data-close>取消</button>
        <button type="submit" class="btn-ink btn-ink-sm">${isEdit ? "儲存" : "加到書架"}</button>
      </div>
    </form>
  `, (root) => {
    root.addEventListener("click", (e) => {
      const sw = e.target.closest(".swatch");
      if (!sw) return;
      root.querySelectorAll(".swatch").forEach((s) => s.classList.remove("is-on"));
      sw.classList.add("is-on");
      root.querySelector('[name="cover"]').value = sw.dataset.cover;
    });
    root.querySelector("form").addEventListener("submit", (e) => {
      e.preventDefault();
      const form = e.target;
      const title = form.title.value.trim();
      if (!title) return;
      const author = form.author.value.trim();
      const cover = form.cover.value;
      if (isEdit) {
        book.title = title;
        book.author = author;
        book.cover = cover;
        persist();
        closeModal();
        renderChrome();
        renderView();
        toast("已更新書本資料。");
      } else {
        const created = {
          id: uid(),
          title,
          author,
          cover,
          createdAt: Date.now(),
          sessions: [],
        };
        state.books.push(created);
        persist();
        closeModal();
        view = { name: "book", bookId: created.id };
        renderChrome();
        renderView();
        toast("已加到書架。");
      }
    });
  });
  requestAnimationFrame(() => document.querySelector("#book-title")?.focus());
}

function openFinishModal(book, durationSec) {
  showModal(`
    <h2>記低呢次閱讀</h2>
    <p class="lead">剛才讀咗 ${escapeHtml(formatDuration(durationSec))}。</p>
    <form data-form="finish">
      <div class="field">
        <label for="finish-note">備註／感想（可選）</label>
        <textarea id="finish-note" name="note" maxlength="2000" placeholder="隨手寫低都可以。"></textarea>
      </div>
      <div class="form-actions">
        <button type="button" class="btn-ghost" data-close>返去再計</button>
        <button type="submit" class="btn-ink btn-ink-sm">記低</button>
      </div>
    </form>
  `, (root) => {
    root.querySelector("form").addEventListener("submit", (e) => {
      e.preventDefault();
      const note = e.target.note.value.trim();
      state.timer = null;
      addSession(book, { at: Date.now(), durationSec, note });
      closeModal();
    });
  });
}

function openSessionModal(book, sess) {
  const hours = Math.floor(sess.durationSec / 3600);
  const minutes = Math.floor((sess.durationSec % 3600) / 60);
  showModal(`
    <h2>修改呢次記錄</h2>
    <form data-form="edit-session">
      <div class="duration-row">
        <div class="field">
          <label for="edit-h">小時</label>
          <input id="edit-h" name="hours" type="number" min="0" max="24" value="${hours}" />
        </div>
        <div class="field">
          <label for="edit-m">分鐘</label>
          <input id="edit-m" name="minutes" type="number" min="0" max="59" value="${minutes}" />
        </div>
      </div>
      <div class="field">
        <label for="edit-at">日期同時間</label>
        <input id="edit-at" name="at" type="datetime-local" value="${toDatetimeLocal(sess.at)}" />
      </div>
      <div class="field">
        <label for="edit-note">備註／感想</label>
        <textarea id="edit-note" name="note" maxlength="2000">${escapeHtml(sess.note)}</textarea>
      </div>
      <div class="form-actions">
        <button type="button" class="btn-ghost" data-close>取消</button>
        <button type="submit" class="btn-ink btn-ink-sm">儲存</button>
      </div>
    </form>
  `, (root) => {
    root.querySelector("form").addEventListener("submit", (e) => {
      e.preventDefault();
      const form = e.target;
      const durationSec = (Number(form.hours.value) || 0) * 3600 + (Number(form.minutes.value) || 0) * 60;
      if (durationSec <= 0) {
        toast("時數唔可以係零。");
        return;
      }
      addSession(book, {
        id: sess.id,
        at: fromDatetimeLocal(form.at.value),
        durationSec,
        note: form.note.value.trim(),
      });
      closeModal();
    });
  });
}

function confirmDeleteBook(book) {
  showModal(`
    <h2>刪除呢本書？</h2>
    <p class="lead">《${escapeHtml(book.title)}》嘅所有閱讀記錄都會一併刪走，而且唔可以還原。</p>
    <div class="form-actions">
      <button type="button" class="btn-ghost" data-close>取消</button>
      <button type="button" class="btn-ink btn-ink-sm" style="background:#8b3a3a" data-confirm>確定刪除</button>
    </div>
  `, (root) => {
    root.querySelector("[data-confirm]").addEventListener("click", () => {
      state.books = state.books.filter((b) => b.id !== book.id);
      if (state.timer?.bookId === book.id) state.timer = null;
      persist();
      closeModal();
      goShelf();
      toast("已刪除呢本書。");
    });
  });
}

function confirmDeleteSession(book, sid) {
  showModal(`
    <h2>刪除呢次記錄？</h2>
    <p class="lead">刪咗就唔可以還原。</p>
    <div class="form-actions">
      <button type="button" class="btn-ghost" data-close>取消</button>
      <button type="button" class="btn-ink btn-ink-sm" style="background:#8b3a3a" data-confirm>確定刪除</button>
    </div>
  `, (root) => {
    root.querySelector("[data-confirm]").addEventListener("click", () => {
      book.sessions = book.sessions.filter((s) => s.id !== sid);
      persist();
      closeModal();
      renderChrome();
      renderView();
      toast("已刪除呢次記錄。");
    });
  });
}

function showModal(html, bind) {
  closeModal();
  const root = $("#modal-root");
  root.innerHTML = `<div class="modal-backdrop" role="dialog" aria-modal="true"><div class="modal-sheet">${html}</div></div>`;
  const backdrop = root.querySelector(".modal-backdrop");
  const sheet = root.querySelector(".modal-sheet");
  const gsap = gsapRef();
  if (gsap && !reduced) {
    gsap.to(backdrop, { opacity: 1, duration: 0.3, ease: "power2.out" });
    gsap.to(sheet, { opacity: 1, y: 0, scale: 1, duration: 0.45, ease: "power3.out" });
  } else {
    backdrop.style.opacity = "1";
    sheet.style.transform = "none";
  }
  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop || e.target.closest("[data-close]")) closeModal();
  });
  const onKey = (e) => {
    if (e.key === "Escape") closeModal();
  };
  document.addEventListener("keydown", onKey, { once: true });
  bind?.(sheet);
}

function closeModal() {
  const backdrop = document.querySelector(".modal-backdrop");
  if (!backdrop) return;
  const gsap = gsapRef();
  const done = () => {
    $("#modal-root").innerHTML = "";
  };
  if (gsap && !reduced) {
    gsap.to(backdrop, { opacity: 0, duration: 0.25, onComplete: done });
  } else {
    done();
  }
}
