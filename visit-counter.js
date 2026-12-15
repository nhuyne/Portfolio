/* Tổng lấy từ máy chủ; localStorage chỉ giúp chống đếm lặp. */
(() => {
  "use strict";
  const root = document.getElementById("visit-counter");
  const value = document.getElementById("visit-counter-value");
  if (!root || !value) return;
  const raw = window.EVANS_SETTINGS?.counter?.endpoint;
  let endpoint;
  try {
    if (!raw) return;
    endpoint = new URL(raw, location.href);
    const local = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname) && endpoint.origin === location.origin;
    if ((!local && endpoint.protocol !== "https:") || endpoint.username || endpoint.password ||
        endpoint.search || endpoint.hash || !endpoint.pathname.endsWith("/visits")) return;
  } catch { return; }

  const key = `evans-visit-v1:${endpoint.origin}${endpoint.pathname}`;
  let done = false, running = false, attempts = 0, controller, timer, startTimer, session;
  const optedOut = () => navigator.globalPrivacyControl === true || navigator.doNotTrack === "1";
  function readSession() {
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      if (saved && /^[a-f0-9-]{32,64}$/i.test(saved.id) && Number.isFinite(saved.until) &&
          saved.until > Date.now() && saved.until < Date.now() + 3600000) return saved;
    } catch { /* Bộ nhớ bị chặn: máy chủ vẫn chống refresh lặp. */ }
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    return { id: Array.from(bytes, (n) => n.toString(16).padStart(2, "0")).join(""), until: 0 };
  }
  async function update() {
    if (done || running || document.hidden || attempts >= 2) return;
    running = true; attempts++;
    controller = new AbortController();
    timer = setTimeout(() => controller.abort(), 5000);
    try {
      const privateMode = optedOut();
      if (!privateMode) session ||= readSession();
      const count = !privateMode && session.until <= Date.now();
      const response = await fetch(endpoint.href, {
        method: count ? "POST" : "GET",
        headers: count ? { "Content-Type": "application/json" } : {},
        body: count ? JSON.stringify({ visitId: session.id }) : undefined,
        credentials: "omit", referrerPolicy: "no-referrer", cache: "no-store",
        redirect: "error", signal: controller.signal,
      });
      if (!response.ok || !response.headers.get("content-type")?.includes("application/json")) throw Error("Unavailable");
      const data = await response.json();
      if (!Number.isSafeInteger(data.total) || data.total < 0) throw Error("Invalid total");
      value.textContent = new Intl.NumberFormat("vi-VN").format(data.total);
      root.dataset.state = "connected";
      root.title = "Lượt được ghi nhận từ khi kết nối bộ đếm; không phải khách duy nhất.";
      done = true;
      if (count && Number.isFinite(data.expiresAt) && data.expiresAt > Date.now() && data.expiresAt < Date.now() + 3600000) {
        session.until = data.expiresAt;
        try { localStorage.setItem(key, JSON.stringify(session)); } catch {}
      }
    } catch {
      value.textContent = "Tạm chưa cập nhật";
      root.dataset.state = "unavailable";
    } finally { clearTimeout(timer); running = false; }
  }
  function schedule() {
    clearTimeout(startTimer);
    startTimer = setTimeout(() => {
      if ("requestIdleCallback" in window) requestIdleCallback(update, { timeout: 2000 });
      else update();
    }, 1200);
  }
  if (document.readyState === "complete") schedule();
  else window.addEventListener("load", schedule, { once: true });
  window.addEventListener("online", () => { if (!done) schedule(); });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { clearTimeout(startTimer); controller?.abort(); }
    else if (!done) schedule();
  });
  window.addEventListener("pagehide", () => { clearTimeout(startTimer); controller?.abort(); });
  window.addEventListener("pageshow", (e) => { if (e.persisted && !done) schedule(); });
})();
