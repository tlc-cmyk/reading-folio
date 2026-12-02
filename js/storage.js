const KEY = "mokgwai.v1";

export const COVERS = [
  { id: "forest", value: "#1c3a2c", label: "森林綠" },
  { id: "burgundy", value: "#6b2c32", label: "酒紅" },
  { id: "navy", value: "#243044", label: "墨藍" },
  { id: "ochre", value: "#8a6a3b", label: "赭黃" },
  { id: "charcoal", value: "#2c2c2a", label: "墨炭" },
  { id: "rose", value: "#7a4a4e", label: "薔薇" },
  { id: "slate", value: "#3d4f5f", label: "青灰" },
  { id: "olive", value: "#4a4f32", label: "橄欖" },
];

export function emptyState() {
  return {
    version: 1,
    profile: { name: "", hasSeenIntro: false },
    books: [],
    timer: null,
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return emptyState();
    const data = JSON.parse(raw);
    if (!data || typeof data !== "object") return emptyState();
    return {
      version: 1,
      profile: {
        name: String(data.profile?.name || ""),
        hasSeenIntro: Boolean(data.profile?.hasSeenIntro),
      },
      books: Array.isArray(data.books) ? data.books.map(normalizeBook) : [],
      timer: normalizeTimer(data.timer),
    };
  } catch {
    return emptyState();
  }
}

function normalizeBook(book) {
  return {
    id: String(book.id || uid()),
    title: String(book.title || "無題"),
    author: String(book.author || ""),
    cover: String(book.cover || "forest"),
    createdAt: Number(book.createdAt || Date.now()),
    sessions: Array.isArray(book.sessions)
      ? book.sessions.map((s) => ({
          id: String(s.id || uid()),
          at: Number(s.at || Date.now()),
          durationSec: Math.max(0, Number(s.durationSec) || 0),
          note: String(s.note || ""),
        }))
      : [],
  };
}

function normalizeTimer(timer) {
  if (!timer || !timer.bookId) return null;
  return {
    bookId: String(timer.bookId),
    running: Boolean(timer.running),
    startedAt: Number(timer.startedAt) || Date.now(),
    accumulatedMs: Math.max(0, Number(timer.accumulatedMs) || 0),
  };
}

export function saveState(state) {
  localStorage.setItem(KEY, JSON.stringify(state));
}

export function uid() {
  if (crypto?.randomUUID) return crypto.randomUUID();
  return "id-" + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function coverColor(id) {
  return COVERS.find((c) => c.id === id)?.value || COVERS[0].value;
}
