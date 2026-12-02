const TZ = "Asia/Hong_Kong";

export function formatDuration(totalSec) {
  const sec = Math.max(0, Math.round(Number(totalSec) || 0));
  const hours = Math.floor(sec / 3600);
  const minutes = Math.floor((sec % 3600) / 60);
  const seconds = sec % 60;
  if (hours > 0 && minutes > 0) return `${hours} 小時 ${minutes} 分鐘`;
  if (hours > 0 && seconds > 0 && minutes === 0) return `${hours} 小時`;
  if (hours > 0) return `${hours} 小時`;
  if (minutes > 0 && seconds > 0 && minutes < 2) {
    return `${minutes} 分鐘 ${seconds} 秒`;
  }
  if (minutes > 0) return `${minutes} 分鐘`;
  if (sec === 0) return "0 分鐘";
  return `${seconds} 秒`;
}

export function formatTimer(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n) => String(n).padStart(2, "0");
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

export function formatDateTime(ts) {
  const d = new Date(ts);
  return new Intl.DateTimeFormat("zh-HK", {
    timeZone: TZ,
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: false,
  }).format(d);
}

export function toDatetimeLocal(ts) {
  const d = new Date(ts);
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(d);
  const get = (t) => parts.find((p) => p.type === t)?.value || "00";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}

export function fromDatetimeLocal(value) {
  if (!value) return Date.now();
  const [date, time] = value.split("T");
  const [y, mo, d] = date.split("-").map(Number);
  const [h, mi] = (time || "00:00").split(":").map(Number);
  const guess = new Date(y, mo - 1, d, h, mi, 0);
  return guess.getTime();
}

export function bookTotalSec(book) {
  return (book.sessions || []).reduce((sum, s) => sum + (s.durationSec || 0), 0);
}

export function grandTotalSec(books) {
  return (books || []).reduce((sum, b) => sum + bookTotalSec(b), 0);
}

export function todayTotalSec(books) {
  const now = new Date();
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(now);
  return (books || []).reduce((sum, book) => {
    return (
      sum +
      (book.sessions || []).reduce((s, sess) => {
        const day = new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date(sess.at));
        return day === today ? s + sess.durationSec : s;
      }, 0)
    );
  }, 0);
}

export function lastSessionAt(book) {
  if (!book.sessions?.length) return null;
  return Math.max(...book.sessions.map((s) => s.at));
}

export function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
