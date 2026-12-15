(() => {
  "use strict";
  const themeKey = "evans-theme";
  const page = document.documentElement;
  try {
    if (localStorage.getItem(themeKey) === "light") page.dataset.theme = "light";
  } catch {
    // The button still works when browser storage is unavailable.
  }

  const policy = () => window.EVANS_MEDIA_POLICY.read();
  const carousels = [];
  let backgroundReady = false;
  const data = window.EVANS_CONTENT || {},
    reduced = matchMedia("(prefers-reduced-motion: reduce)"),
    fine = matchMedia("(hover: hover) and (pointer: fine)");
  const dialog = document.getElementById("media-dialog"),
    stage = document.getElementById("modal-stage");
  let activePlayer = null,
    modalItems = [],
    modalIndex = 0,
    previousFocus = null,
    oldOverflow = "";
  const paths = {
    arrow: "M4 12h15m-6-6 6 6-6 6",
    left: "m14 6-6 6 6 6",
    right: "m9 6 6 6-6 6",
    diagonal: "M6 18 18 6M6 6h12v12",
    play: "m8 5 11 7-11 7Z",
    pause: "M9 5v14m6-14v14",
    fullscreen: "M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5",
    globe:
      "M3 12h18M12 3c5 5 5 13 0 18-5-5-5-13 0-18ZM21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0",
    muted: "M10 5 5 9H2v6h3l5 4ZM16 9l6 6m0-6-6 6",
    volume: "M10 5 5 9H2v6h3l5 4ZM14 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12",
    close: "m6 6 12 12M18 6 6 18",
    film: "M3 5h13v14H3ZM16 10l5-3v10l-5-3",
    folder: "M3 7a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v9H3ZM3 11h18",
    bulb: "M8 17c0-4-3-4-3-8a7 7 0 0 1 14 0c0 4-3 4-3 8ZM8 20h8m-6 3h4",
    camera: "M3 7h4l2-3h6l2 3h4v13H3ZM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
    chat: "M20 11a8 8 0 0 1-8 8H5l-3 3V11a9 9 0 0 1 18 0Z",
    document: "M6 3h9l4 4v14H6ZM15 3v5h4M9 12h7m-7 4h7",
    check: "m5 12 4 4L20 5",
    graduate: "m2 8 10-5 10 5-10 5ZM6 10v7c4 3 8 3 12 0v-7m4-2v9",
    pen: "m14 4 6 6M4 20l5-1L21 7a2 2 0 0 0-4-4L5 15ZM3 22h19",
    mail: "M3 5h18v14H3ZM4 6l8 7 8-7",
    copy: "M8 8h12v13H8ZM15 8V3H3v13h5",
    infinity:
      "M12 12C9 7 7 6 5 7a5 5 0 0 0 0 10c2 1 4 0 7-5Zm0 0c3-5 5-6 7-5a5 5 0 0 1 0 10c-2 1-4 0-7-5Z",
    menu: "M4 6h16M4 12h16M4 18h16",
  };
  function icon(name) {
    const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("viewBox", "0 0 24 24");
    s.setAttribute("class", "icon");
    s.setAttribute("aria-hidden", "true");
    const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
    p.setAttribute("d", paths[name] || paths.play);
    if (name === "play") {
      p.setAttribute("fill", "currentColor");
      p.setAttribute("stroke", "none");
    }
    s.append(p);
    return s;
  }
  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function setupTheme() {
    const nav = document.querySelector(".header nav");
    if (!nav) return;
    const toggle = nav.querySelector(".theme-toggle") || el("button", "theme-toggle");
    const label = el("span");
    toggle.type = "button";
    toggle.setAttribute("role", "switch");
    toggle.setAttribute("aria-label", "Chế độ sáng");
    toggle.replaceChildren(icon("bulb"), label);
    label.setAttribute("aria-hidden", "true");
    if (!toggle.isConnected) nav.insertBefore(toggle, nav.querySelector('a[href="#lien-he"]'));

    function updateToggle() {
      const light = page.dataset.theme === "light";
      toggle.setAttribute("aria-checked", String(light));
      toggle.title = light ? "Tắt đèn" : "Bật đèn";
      label.textContent = toggle.title;
      document.querySelector('meta[name="theme-color"]')
        ?.setAttribute("content", getComputedStyle(page).getPropertyValue("--bg").trim());
    }

    toggle.addEventListener("click", () => {
      page.dataset.theme = page.dataset.theme === "light" ? "dark" : "light";
      updateToggle();
      try {
        localStorage.setItem(themeKey, page.dataset.theme);
      } catch {}
    });
    updateToggle();
    toggle.disabled = false;
  }
  function url(value) {
    if (typeof value !== "string" || !value.trim()) return "";
    try {
      const u = new URL(value, document.baseURI);
      if (u.username || u.password) return "";
      const supported = (u.protocol === "https:" ||
        (u.protocol === "http:" && location.protocol !== "https:")) ||
        (location.protocol === "file:" && u.protocol === "file:");
      return supported ? u.href : "";
    } catch {
      return "";
    }
  }
  function poster(node, value) {
    const o = typeof value === "string" ? { src: value } : value || {};
    const src = url(o.src);
    if (src) node.style.backgroundImage = `url(${JSON.stringify(src)})`;
    if (Number.isInteger(o.panel)) {
      node.style.backgroundSize = "400% auto";
      node.style.backgroundPosition = `${(Math.max(0, Math.min(3, o.panel)) / 3) * 100}% ${o.y || "50%"}`;
    }
  }
  function stopPlayback() {
    activePlayer?.stop();
  }
  const manifestController = new AbortController();
  const manifestTimeout = setTimeout(() => manifestController.abort(), 1800);
  const posterManifest = fetch("./videos/posters.json", {
    cache: "no-cache",
    signal: manifestController.signal,
  })
    .then((response) => response.ok ? response.json() : {})
    .then((value) => value && typeof value === "object" && !Array.isArray(value) ? value : {})
    .catch(() => ({}))
    .finally(() => clearTimeout(manifestTimeout));
  let thumbnailCache = Promise.resolve(null);
  try {
    if ("caches" in window)
      thumbnailCache = caches.open("evans-video-thumbnails-v2").catch(() => null);
  } catch {
    // Frame extraction also works when browser storage is unavailable.
  }
  function thumbnailKey(src) {
    const key = new URL(src);
    key.searchParams.set("evans-thumbnail", "v2");
    return key.href;
  }
  async function readThumbnail(src) {
    try {
      const cache = await thumbnailCache;
      const response = await cache?.match(thumbnailKey(src));
      if (!response) return null;
      const age = Date.now() - Number(response.headers.get("X-Evans-Cached-At"));
      if (!Number.isFinite(age) || age < 0 || age > 86400000) {
        await cache.delete(thumbnailKey(src));
        return null;
      }
      return await response.blob();
    } catch {
      return null;
    }
  }
  async function rememberThumbnail(src, canvas) {
    try {
      const cache = await thumbnailCache;
      if (!cache) return;
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/webp", 0.76));
      if (!blob) return;
      await cache.put(thumbnailKey(src), new Response(blob, {
        headers: { "Content-Type": blob.type, "X-Evans-Cached-At": String(Date.now()) },
      }));
      const keys = await cache.keys();
      for (const key of keys.slice(0, Math.max(0, keys.length - 100)))
        await cache.delete(key);
    } catch {
      // A full cache or cross-origin clip still has its in-memory thumbnail.
    }
  }
  const thumbnailQueue = [];
  const runningThumbnails = new Set();
  let loadingThumbnails = 0;
  function mediaJobs() {
    return [...runningThumbnails].filter((job) => job.extracting && !job.player.buffering).length +
      [...bufferPlayers].filter((player) => player.buffering).length;
  }
  function frameAllowed(job) {
    return backgroundReady && !document.hidden && !dialog.open && !activePlayer?.isPlaying() &&
      policy().automatic && Number.isFinite(job.player.bufferPriority) &&
      (job.player.buffering || mediaJobs() < policy().concurrency);
  }
  function loadThumbnails() {
    if (document.hidden || dialog.open) return;
    thumbnailQueue.sort((a, b) => a.priority - b.priority);
    const limit = policy().thumbnails;
    while (loadingThumbnails < limit && thumbnailQueue.length) {
      const index = thumbnailQueue.findIndex((job) => job.phase !== "frame" || frameAllowed(job));
      if (index < 0) break;
      const [job] = thumbnailQueue.splice(index, 1);
      loadingThumbnails++;
      runningThumbnails.add(job);
      job.load().catch(() => {}).finally(() => {
        runningThumbnails.delete(job);
        loadingThumbnails--;
        loadThumbnails();
      });
    }
  }
  const bufferPlayers = new Set();
  const retainedBuffers = new Set();
  let bufferTimer = 0;
  let bufferDue = Infinity;
  function scheduleBuffering(delay = 100) {
    const due = performance.now() + delay;
    if (bufferTimer && bufferDue <= due) return;
    clearTimeout(bufferTimer);
    bufferDue = due;
    bufferTimer = setTimeout(() => {
      bufferTimer = 0;
      bufferDue = Infinity;
      bufferVideos();
    }, delay);
  }
  function bufferVideos() {
    const budget = policy();
    const limited = !budget.automatic;
    const capacity = budget.capacity;
    const candidates = [...bufferPlayers]
      .filter((player) => Number.isFinite(player.bufferPriority) &&
        (budget.automatic || performance.now() < player.intentUntil))
      .map((player) => {
        const rect = player.frame.getBoundingClientRect();
        const away = Math.max(0, rect.top - innerHeight, -rect.bottom);
        const intent = performance.now() < player.intentUntil ? -20 : 0;
        return { player, priority: player.bufferPriority + away / 200 + intent };
      })
      .sort((a, b) => a.priority - b.priority);
    const wanted = new Set(candidates.slice(0, capacity).map(({ player }) => player));
    if (activePlayer) wanted.add(activePlayer);
    if (document.hidden || dialog.open) {
      wanted.clear();
      if (activePlayer?.expanded()) wanted.add(activePlayer);
    }
    for (const player of retainedBuffers) {
      if (!wanted.has(player)) {
        retainedBuffers.delete(player);
        player.releaseBuffer();
      }
    }
    for (const player of wanted) retainedBuffers.add(player);
    if (document.hidden || dialog.open || !backgroundReady) return;

    const playing = activePlayer?.isPlaying();
    if (playing && (limited || !activePlayer.canShareBandwidth())) {
      for (const player of retainedBuffers) {
        if (player !== activePlayer && player.buffering)
          player.releaseBuffer();
      }
      return;
    }
    const concurrency = playing ? 1 : budget.concurrency;
    let loading = mediaJobs();
    for (const { player } of candidates) {
      if (loading >= concurrency) break;
      if (wanted.has(player) && player.canBuffer()) {
        player.preloadPlayback();
        loading++;
      }
    }
    const retries = [...wanted].map((player) => player.retryDelay()).filter((delay) => delay > 0);
    if (loading < concurrency && retries.length)
      scheduleBuffering(Math.min(...retries) + 20);
    loadThumbnails();
  }
  const players = new WeakMap();
  const playerObserver =
    "IntersectionObserver" in window
      ? new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              const player = players.get(entry.target);
              if (
                entry.intersectionRatio < 0.12 &&
                player === activePlayer &&
                !player.expanded()
              )
                player.stop();
            }
          },
          { threshold: 0.12 },
        )
      : null;

  function inlinePlayer(frame, item, format, { onSelect, canPreview = () => true } = {}) {
    const title = item.title || item.category || "Video";
    const src = url(item.src);
    const isIntro = item.id === "intro";
    frame.classList.add("inline-player");
    frame.dataset.videoId = item.id || "";
    const video = el("video", "inline-video");
    video.defaultMuted = true;
    video.muted = true;
    video.playsInline = true;
    video.preload = "none";
    video.disablePictureInPicture = true;
    video.tabIndex = -1;
    video.setAttribute("aria-label", title);

    const placeholder = el("div", "inline-placeholder");
    const message = el("span", "inline-message", "Đang chuẩn bị video");
    const retryButton = el("button", "inline-retry", "Thử lại");
    retryButton.type = "button";
    retryButton.hidden = true;
    retryButton.setAttribute("aria-label", `Thử tải lại · ${title}`);
    placeholder.append(
      icon("film"),
      message,
      retryButton,
    );
    const hit = el("button", "inline-hit");
    hit.type = "button";
    hit.setAttribute("aria-label", `Phát từ đầu có tiếng · ${title}`);
    hit.title = "Phát từ đầu có tiếng";
    const play = el("span", "play-button");
    play.append(icon("play"));
    hit.append(play);

    const volumeButton = el("button", "inline-control inline-volume");
    volumeButton.type = "button";
    volumeButton.hidden = true;
    const controls = el("div", "inline-controls");
    const pauseButton = el("button", "inline-control");
    pauseButton.type = "button";
    pauseButton.setAttribute("aria-label", `Tạm dừng ${title}`);
    pauseButton.title = "Tạm dừng";
    pauseButton.hidden = true;
    pauseButton.append(icon("pause"));
    const fullscreenButton = el("button", "inline-control");
    fullscreenButton.type = "button";
    fullscreenButton.setAttribute("aria-label", `Toàn màn hình · ${title}`);
    fullscreenButton.title = "Toàn màn hình";
    fullscreenButton.append(icon("fullscreen"));
    controls.append(pauseButton, fullscreenButton);
    const progress = el("span", "inline-progress");
    const bar = el("span");
    progress.append(bar);
    progress.setAttribute("aria-hidden", "true");
    const seek = el("input", "inline-seek");
    seek.type = "range";
    seek.min = "0";
    seek.max = "1000";
    seek.step = "1";
    seek.value = "0";
    seek.hidden = true;
    seek.setAttribute("aria-label", `Tua video · ${title}`);
    const time = el("span", "inline-time", "0:00");
    time.hidden = true;
    time.setAttribute("aria-hidden", "true");
    const loadingHint = el("span", "inline-loading", "Đang tải video…");
    loadingHint.setAttribute("role", "status");
    loadingHint.hidden = true;
    frame.append(placeholder, video, hit, volumeButton, controls, progress, seek, time, loadingHint);

    let timer = 0,
      attempt = 0,
      hoverArmed = true,
      previewing = false,
      expanding = false,
      unavailable = false,
      posterSrc = url(typeof item.poster === "string" ? item.poster : item.poster?.src),
      thumbnailJob = null,
      thumbnailReady = false,
      finishThumbnail = null,
      bufferTimeout = 0,
      bufferRetryAt = 0,
      videoFrameCallback = 0;
    let loadingTimer = 0;
    let playbackBlocked = false;
    const player = {
      stop,
      expanded,
      prepareThumbnail,
      hit,
      frame,
      bufferPriority: Infinity,
      intentUntil: 0,
      buffering: false,
      setBufferPriority,
      preloadPlayback,
      releaseBuffer: () => releaseSource(true),
      canBuffer: () => !unavailable && !player.buffering &&
        Date.now() >= bufferRetryAt && !playbackReady(),
      retryDelay: () => Math.max(0, bufferRetryAt - Date.now()),
      canShareBandwidth,
      isManualPlayback: () => !previewing && !video.paused,
      isPlaying: () => !video.paused,
    };

    function attachSource(preload = "metadata") {
      video.preload = preload;
      if (video.hasAttribute("src")) return;
      if (video.requestVideoFrameCallback) {
        videoFrameCallback = video.requestVideoFrameCallback(() => {
          videoFrameCallback = 0;
          if (!video.seeking && video.readyState >= video.HAVE_CURRENT_DATA)
            showFirstFrame();
        });
      }
      video.src = src;
    }
    function playbackReady() {
      if (video.readyState < video.HAVE_FUTURE_DATA) return false;
      const seconds = policy().seconds;
      const target = Number.isFinite(video.duration) ? Math.min(seconds, video.duration) : seconds;
      const ranges = video.buffered;
      return ranges.length > 0 && ranges.start(0) <= 0.05 &&
        ranges.end(0) >= target - 0.05;
    }
    function canShareBandwidth() {
      const target = Number.isFinite(video.duration)
        ? Math.min(video.currentTime + 10, video.duration - 0.05)
        : video.currentTime + 10;
      for (let i = 0; i < video.buffered.length; i++) {
        if (video.buffered.start(i) <= video.currentTime + 0.05 &&
            video.buffered.end(i) >= target &&
            video.readyState >= video.HAVE_FUTURE_DATA) return true;
      }
      return false;
    }
    function finishBuffer() {
      clearTimeout(bufferTimeout);
      player.buffering = false;
      scheduleBuffering();
    }
    function setBufferPriority(priority) {
      if (player.bufferPriority === priority) return;
      player.bufferPriority = priority;
      scheduleBuffering();
    }
    function preloadPlayback() {
      player.buffering = true;
      bufferTimeout = setTimeout(() => {
        bufferRetryAt = Date.now() + 15000;
        video.preload = "metadata";
        finishBuffer();
        scheduleBuffering(15000);
      }, 20000);
      attachSource("auto");
    }
    function checkBuffer() {
      if (activePlayer === player && !video.paused) scheduleBuffering(200);
      if (!player.buffering || !playbackReady()) return;
      video.preload = "metadata";
      finishBuffer();
    }
    function hintPlayback() {
      player.intentUntil = performance.now() + 2000;
      bufferRetryAt = 0;
      scheduleBuffering(0);
    }
    function releaseSource(force = false) {
      if (!force && retainedBuffers.has(player) && !unavailable) {
        finishThumbnail?.();
        return;
      }
      clearTimeout(bufferTimeout);
      player.buffering = false;
      if (videoFrameCallback) {
        video.cancelVideoFrameCallback(videoFrameCallback);
        videoFrameCallback = 0;
      }
      if (video.hasAttribute("src")) {
        video.removeAttribute("src");
        video.load();
        frame.classList.remove("has-frame");
        bar.style.transform = "scaleX(0)";
      }
      finishThumbnail?.();
    }
    function prepareThumbnail(priority) {
      if (!src || thumbnailReady || unavailable || frame.classList.contains("has-frame")) return;
      if (thumbnailJob) {
        thumbnailJob.priority = Math.min(thumbnailJob.priority, priority);
        return;
      }
      const job = {
        player,
        priority,
        phase: "poster",
        extracting: false,
        parked: false,
        load: async () => {
          if (thumbnailReady || unavailable) { thumbnailJob = null; return; }
          if (job.phase === "poster") {
          const manifest = await posterManifest;
          const savedPoster = posterSrc || url(Object.hasOwn(manifest, item.id) ? manifest[item.id] : "");
          if (savedPoster && await showPoster(savedPoster)) {
            thumbnailJob = null;
            return;
          }
          const cached = await readThumbnail(src);
          if (cached) {
            const local = URL.createObjectURL(cached);
            const shown = await showPoster(local);
            URL.revokeObjectURL(local);
            if (shown) {
              thumbnailJob = null;
              return;
            }
          }
          job.phase = "frame";
          }
          if (!frameAllowed(job)) { thumbnailQueue.push(job); return; }
          job.extracting = true;
          job.parked = false;
          return new Promise((resolve) => {
            if (thumbnailReady || unavailable) {
              thumbnailJob = null;
              resolve();
              return;
            }
            const timeout = setTimeout(() => {
              if (activePlayer === player) finishThumbnail?.();
              else releaseSource();
            }, 10000);
            finishThumbnail = () => {
              clearTimeout(timeout);
              if (!job.parked) thumbnailJob = null;
              job.extracting = false;
              job.cancel = null;
              finishThumbnail = null;
              resolve();
              scheduleBuffering(0);
            };
            job.cancel = () => {
              job.parked = true;
              finishThumbnail?.();
              if (!retainedBuffers.has(player)) releaseSource(true);
              thumbnailQueue.push(job);
            };
            if (video.readyState >= video.HAVE_CURRENT_DATA) showFirstFrame();
            else if (!player.buffering) attachSource();
          });
        },
      };
      thumbnailJob = job;
      thumbnailQueue.push(job);
      queueMicrotask(loadThumbnails);
    }
    function showPoster(imageSrc) {
      return new Promise((resolve) => {
        const image = el("img", "inline-poster");
        image.alt = "";
        image.decoding = "async";
        image.fetchPriority = isIntro ? "high" : "low";
        const timeout = setTimeout(() => finish(false), 5000);
        function finish(loaded) {
          clearTimeout(timeout);
          image.onload = image.onerror = null;
          if (loaded) {
            thumbnailReady = true;
            frame.classList.add("has-poster");
          } else image.remove();
          resolve(loaded);
        }
        image.onload = () => finish(true);
        image.onerror = () => finish(false);
        frame.insertBefore(image, hit);
        image.src = imageSrc;
      });
    }
    function saveThumbnail() {
      if (thumbnailReady) return true;
      const { videoWidth, videoHeight } = video;
      if (!videoWidth || !videoHeight) return false;

      const canvas = el("canvas", "inline-poster");
      const limit = isIntro ? 640 : 480;
      const scale = Math.min(1, limit / Math.max(videoWidth, videoHeight));
      canvas.width = Math.max(1, Math.round(videoWidth * scale));
      canvas.height = Math.max(1, Math.round(videoHeight * scale));
      const context = canvas.getContext("2d", { alpha: false });
      if (!context) return false;
      try {
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
      } catch {
        return false;
      }
      canvas.setAttribute("aria-hidden", "true");
      frame.insertBefore(canvas, hit);
      frame.classList.add("has-poster");
      thumbnailReady = true;
      rememberThumbnail(src, canvas);
      return true;
    }
    function showFirstFrame() {
      const saved = saveThumbnail();
      if (activePlayer === player || !saved) {
        frame.classList.add("has-frame");
        finishThumbnail?.();
      } else {
        releaseSource();
      }
    }
    function expanded() {
      return (
        expanding ||
        document.fullscreenElement === video ||
        video.webkitDisplayingFullscreen
      );
    }
    function updateSound() {
      const action = video.muted ? "Bật tiếng" : "Tắt tiếng";
      volumeButton.setAttribute("aria-label", `${action} · ${title}`);
      volumeButton.title = action;
      volumeButton.replaceChildren(icon(video.muted ? "muted" : "volume"));
    }
    function updateLoading(loading) {
      clearTimeout(loadingTimer);
      if (playbackBlocked && !loading) {
        loadingHint.textContent = "Chưa thể phát. Bấm video để thử lại.";
        loadingHint.hidden = false;
        frame.classList.remove("is-buffering");
        return;
      }
      loadingHint.hidden = !loading;
      loadingHint.textContent = "Đang tải video…";
      frame.classList.toggle("is-buffering", loading);
      if (loading) loadingTimer = setTimeout(() => {
        loadingHint.textContent = "Mạng chậm, video vẫn đang được tải…";
      }, 6000);
    }
    function updatePlayControl() {
      const action = video.paused ? "Tiếp tục" : "Tạm dừng";
      const manual = frame.classList.contains("has-manual-playback");
      pauseButton.hidden = video.paused && !manual;
      pauseButton.title = action;
      pauseButton.setAttribute("aria-label", `${action} ${title}`);
      pauseButton.replaceChildren(icon(video.paused ? "play" : "pause"));
      volumeButton.hidden = video.paused && !manual;
    }
    function updateProgress() {
      const duration = video.duration;
      const valid = Number.isFinite(duration) && duration > 0;
      const fraction = valid ? Math.min(1, video.currentTime / duration) : 0;
      bar.style.transform = `scaleX(${fraction})`;
      seek.disabled = !valid;
      if (!seek.matches(":active")) seek.value = String(Math.round(fraction * 1000));
      const elapsed = formatTime(video.currentTime);
      const total = formatTime(duration);
      seek.setAttribute("aria-valuetext", `${elapsed} trên ${total}`);
      time.textContent = `${elapsed} / ${total}`;
    }
    function stop(unload = true) {
      clearTimeout(timer);
      attempt++;
      previewing = false;
      video.pause();
      if (unload) releaseSource();
      if (unload && thumbnailReady) frame.classList.remove("has-frame");
      if (unload) bar.style.transform = "scaleX(0)";
      if (unload) {
        playbackBlocked = false;
        seek.hidden = time.hidden = true;
        frame.classList.remove("has-manual-playback");
      }
      if (unload) video.muted = true;
      frame.classList.remove("is-playing");
      pauseButton.hidden = true;
      volumeButton.hidden = true;
      if (unload && activePlayer === player) activePlayer = null;
      updateLoading(false);
      updateSound();
      updatePlayControl();
      queueMicrotask(loadThumbnails);
      scheduleBuffering();
    }
    function playVideo(withSound, isPreview, restart = false) {
      clearTimeout(timer);
      if (unavailable || dialog.open || document.hidden) return;
      if (
        isPreview &&
        (!canPreview() || !frame.matches(":hover") ||
          frame.closest(".is-dragging") || !policy().preview || activePlayer?.isManualPlayback())
      ) return;
      if (activePlayer !== player) stopPlayback();
      activePlayer = player;
      hoverArmed = false;
      previewing = isPreview;
      playbackBlocked = false;
      frame.classList.toggle("has-manual-playback", !isPreview);
      seek.hidden = time.hidden = isPreview;
      video.loop = isPreview || isIntro;
      video.muted = !withSound;
      clearTimeout(bufferTimeout);
      player.buffering = false;
      backgroundReady = true;
      attachSource("auto");
      if (restart && video.currentTime !== 0) {
        video.currentTime = 0;
        bar.style.transform = "scaleX(0)";
      }
      updateLoading(!isPreview && video.readyState < video.HAVE_FUTURE_DATA);
      const current = ++attempt;
      video.play().catch(() => {
        if (current !== attempt) return;
        if (video.error) showUnavailable();
        else if (isPreview) stop();
        else {
          stop(false);
          playbackBlocked = true;
          loadingHint.textContent = "Chưa thể phát. Bấm video để thử lại.";
          loadingHint.hidden = false;
        }
      });
      for (const job of runningThumbnails) {
        if (job.player !== player) job.cancel?.();
      }
      scheduleBuffering(0);
      updateSound();
    }
    async function fullscreen() {
      if (unavailable) return;
      onSelect?.();
      expanding = true;
      playVideo(video.paused || previewing || !video.muted, false, previewing);
      video.controls = true;
      try {
        if (document.fullscreenEnabled && video.requestFullscreen) {
          await video.requestFullscreen();
          return;
        }
        if (video.webkitSupportsFullscreen && video.webkitEnterFullscreen) {
          video.webkitEnterFullscreen();
          return;
        }
      } catch {
        // The enlarged player also works in embeds that block fullscreen.
      } finally {
        expanding = false;
      }
      video.controls = false;
      openMedia(
        [{ ...item, muted: video.muted, startAt: video.currentTime }],
        0,
        format,
      );
    }
    function showUnavailable() {
      const manualFailure = activePlayer === player && !previewing;
      unavailable = true;
      stop();
      frame.classList.add("is-unavailable");
      message.textContent = "Chưa tải được video";
      hit.disabled = true;
      fullscreenButton.disabled = true;
      retryButton.hidden = !src;
      if (manualFailure && src) retryButton.focus({ preventScroll: true });
    }

    retryButton.addEventListener("click", () => {
      unavailable = false;
      bufferRetryAt = 0;
      frame.classList.remove("is-unavailable");
      hit.disabled = fullscreenButton.disabled = false;
      retryButton.hidden = true;
      message.textContent = "Đang chuẩn bị video";
      onSelect?.();
      hit.focus({ preventScroll: true });
      playVideo(true, false, true);
    });
    seek.addEventListener("input", () => {
      if (!Number.isFinite(video.duration) || video.duration <= 0) return;
      video.currentTime = Number(seek.value) / 1000 * video.duration;
      updateProgress();
    });
    frame.addEventListener("pointerenter", hintPlayback);
    frame.addEventListener("focusin", hintPlayback);
    frame.addEventListener("pointerdown", hintPlayback, { passive: true });
    frame.addEventListener("pointermove", (event) => {
      if (
        !hoverArmed || unavailable || !video.paused || !canPreview() ||
        !fine.matches || reduced.matches || event.pointerType === "touch" ||
        event.buttons || navigator.connection?.saveData
      ) return;
      hoverArmed = false;
      timer = setTimeout(() => playVideo(false, true), 400);
    });
    frame.addEventListener("pointerleave", () => {
      clearTimeout(timer);
      hoverArmed = true;
      if (previewing && !expanded()) stop();
    });
    hit.addEventListener("click", () => {
      onSelect?.();
      playVideo(true, false, true);
    });
    volumeButton.addEventListener("click", () => {
      if (previewing) playVideo(true, false, true);
      else video.muted = !video.muted;
    });
    pauseButton.addEventListener("click", () => {
      if (video.paused) playVideo(!video.muted, false);
      else stop(false);
    });
    fullscreenButton.addEventListener("click", fullscreen);
    video.addEventListener("loadedmetadata", () => {
      updateProgress();
      if (thumbnailJob && activePlayer !== player &&
          video.readyState < video.HAVE_CURRENT_DATA && video.duration > 0)
        video.currentTime = Math.min(0.001, video.duration / 2);
    });
    video.addEventListener("loadeddata", () => {
      if (!video.requestVideoFrameCallback && !video.seeking)
        requestAnimationFrame(showFirstFrame);
    });
    video.addEventListener("seeked", () => {
      if (!thumbnailReady && video.readyState >= video.HAVE_CURRENT_DATA)
        requestAnimationFrame(showFirstFrame);
    });
    video.addEventListener("progress", checkBuffer);
    video.addEventListener("canplaythrough", checkBuffer);
    video.addEventListener("suspend", checkBuffer);
    video.addEventListener("waiting", () => {
      scheduleBuffering(0);
      if (!previewing && activePlayer === player && !video.paused)
        updateLoading(true);
    });
    video.addEventListener("canplay", () => updateLoading(false));
    video.addEventListener("playing", () => {
      frame.classList.add("has-frame", "is-playing");
      updatePlayControl();
      updateLoading(false);
      updateSound();
    });
    video.addEventListener("pause", () => {
      frame.classList.remove("is-playing");
      updatePlayControl();
      updateLoading(false);
      updateSound();
      scheduleBuffering();
    });
    video.addEventListener("volumechange", updateSound);
    video.addEventListener("ended", () => stop());
    video.addEventListener("error", () => {
      if (!video.hasAttribute("src")) return;
      if (activePlayer === player) showUnavailable();
      else {
        bufferRetryAt = Date.now() + 30000;
        releaseSource(true);
        scheduleBuffering(30000);
      }
    });
    video.addEventListener("timeupdate", updateProgress);
    video.addEventListener("fullscreenchange", () => {
      video.controls = document.fullscreenElement === video;
    });
    video.addEventListener("webkitendfullscreen", () => (video.controls = false));
    updateSound();
    if (!src) showUnavailable();
    bufferPlayers.add(player);
    players.set(frame, player);
    playerObserver?.observe(frame);
    return player;
  }
  function formatTime(value) {
    const seconds = Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  }
  function card(item, index, format, onSelect, canPreview) {
    const node = el("div", "video-card");
    node.dataset.itemId = item.id || String(index);
    const frame = el("div", "thumb");
    const player = inlinePlayer(frame, item, format, { onSelect, canPreview });
    const caption = el("p", "card-caption", item.title || item.category || "Video");
    node.append(frame);
    return { node, player, caption };
  }
  class Carousel {
    constructor(root, items, format) {
      carousels.push(this);
      this.viewport = root.querySelector(".carousel-viewport");
      this.track = root.querySelector(".carousel-track");
      this.announcement = root.querySelector(".carousel-announcement");
      this.items = (Array.isArray(items) ? items : []).filter(Boolean);
      this.index = -1;
      this.position = 0;
      this.target = 0;
      this.motionFrame = 0;
      this.drag = null;
      this.dragFrame = 0;
      this.suppressClickUntil = 0;
      this.wheelDelta = 0;
      this.wheelTimer = 0;
      this.nearViewport = !("IntersectionObserver" in window);
      this.lastDirection = 1;

      root.dataset.loop = String(this.items.length > 1);
      if (!this.items.length) {
        this.viewport.replaceChildren(
          el("p", "gallery-empty", "Tác phẩm sẽ được cập nhật tại đây."),
        );
        return;
      }

      this.cards = this.items.map((item, index) =>
        card(item, index, format, () => this.select(index), () => this.index === index),
      );
      const captions = el("div", "carousel-captions");
      captions.setAttribute("aria-hidden", "true");
      captions.append(...this.cards.map(({ caption }) => caption));
      this.track.append(...this.cards.map(({ node }) => node));
      this.track.after(captions);
      this.viewport.tabIndex = -1;
      this.measure();
      this.select(0);
      if ("IntersectionObserver" in window) {
        const observer = new IntersectionObserver(([entry]) => {
          this.nearViewport = entry.isIntersecting;
          this.warmThumbnails();
        }, { rootMargin: "700px 0px" });
        observer.observe(root);
      }
      this.geometryFrame = 0;
      if ("ResizeObserver" in window) {
        new ResizeObserver(() => {
          if (!this.geometryFrame) this.geometryFrame = requestAnimationFrame(() => {
            this.geometryFrame = 0;
            this.measure();
          });
        }).observe(this.track);
      } else {
        window.addEventListener("resize", () => this.measure());
      }
      if (this.items.length < 2) return;

      root.querySelector(".carousel-prev").addEventListener("click", () => this.move(-1));
      root.querySelector(".carousel-next").addEventListener("click", () => this.move(1));
      root.querySelectorAll(".carousel-prev, .carousel-next").forEach((button) => { button.disabled = false; });
      this.viewport.addEventListener("keydown", (event) => {
        if (event.target.closest("input, textarea, select")) return;
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        this.move(event.key === "ArrowRight" ? 1 : -1);
      });
      this.viewport.addEventListener("wheel", (event) => this.onWheel(event), { passive: false });
      this.viewport.addEventListener("pointerdown", (event) => this.startDrag(event));
      this.viewport.addEventListener("pointermove", (event) => this.moveDrag(event));
      this.viewport.addEventListener("pointerup", (event) => this.endDrag(event));
      this.viewport.addEventListener("pointercancel", (event) => this.endDrag(event, true));
      this.viewport.addEventListener("lostpointercapture", (event) => this.endDrag(event, true));
      this.viewport.addEventListener("pointerleave", () => {
        if (!this.drag?.moved) this.drag = null;
      });
      this.viewport.addEventListener("dragstart", (event) => event.preventDefault());
      this.viewport.addEventListener("click", (event) => {
        if (event.detail && performance.now() < this.suppressClickUntil) {
          event.preventDefault();
          event.stopImmediatePropagation();
        }
      }, true);
    }
    suspend() {
      cancelAnimationFrame(this.motionFrame);
      cancelAnimationFrame(this.dragFrame);
      cancelAnimationFrame(this.geometryFrame);
      this.motionFrame = this.dragFrame = this.geometryFrame = 0;
      this.drag = null;
      this.viewport.classList.remove("is-moving", "is-dragging");
      if (this.cards?.length) { this.target = this.index; this.render(this.index); }
    }
    distance(index, center) {
      const count = this.cards.length;
      const offset = index - center;
      if (count <= 2) return offset;
      return offset - count * Math.floor((offset + count / 2) / count);
    }
    measure() {
      const style = getComputedStyle(this.track);
      const near = parseFloat(style.getPropertyValue("--near"));
      const far = parseFloat(style.getPropertyValue("--far"));
      const tilt = parseFloat(style.getPropertyValue("--tilt-angle"));
      this.step = Math.max(1, this.cards[0].node.offsetWidth * near / 100);
      // Each position describes X, Y, depth, rotation, scale and opacity.
      this.poses = [
        [0, 0, 0, 0, 1, 1],
        [near, 5, -32, tilt, 0.89, 0.78],
        [far, 10, -94, 26, 0.71, 0.50],
        [far + 45, 15, -160, 32, 0.65, 0],
      ];
      this.render(this.position);
    }
    render(position) {
      this.position = position;
      const count = this.cards.length;
      const fadeAtWrap = count > 2 && count < 6;
      const limit = fadeAtWrap ? count / 2 : 3;
      for (const [index, { node, caption }] of this.cards.entries()) {
        const offset = this.distance(index, position);
        const distance = Math.abs(offset);
        const outside = distance >= limit;
        node.classList.toggle("is-outside", outside);
        if (caption.hidden !== outside) caption.hidden = outside;
        if (outside) continue;

        const edge = Math.floor(distance);
        const fraction = distance - edge;
        const from = this.poses[edge];
        const to = this.poses[edge + 1];
        const [shift, drop, depth, tilt, scale, opacity] = from.map(
          (value, i) => value + (to[i] - value) * fraction,
        );
        const side = Math.sign(offset);
        const fade = fadeAtWrap ? Math.min(1, (limit - distance) * 4) : 1;
        node.style.transform =
          `translate3d(${side * shift}%, ${drop}px, ${depth}px) rotateY(${side * tilt}deg) scale(${scale})`;
        node.style.opacity = opacity * fade;
        node.style.zIndex = Math.round((3 - distance) * 100);
      }
    }
    updateSelection(index) {
      if (index === this.index) return;
      const moveFocus = this.track.contains(document.activeElement);
      if (this.index >= 0) {
        this.lastDirection = Math.sign(this.distance(index, this.index)) || this.lastDirection;
        stopPlayback();
      }
      this.index = index;

      for (const [i, { node, player, caption }] of this.cards.entries()) {
        const offset = this.distance(i, index);
        node.dataset.slot = caption.dataset.slot = String(offset);
        node.inert = Math.abs(offset) > 2;
        node.setAttribute("role", "group");
        node.setAttribute("aria-label", `${i + 1}/${this.cards.length} · ${this.items[i].title || "Video"}`);
        player.hit.tabIndex = offset === 0 ? 0 : -1;
      }
      this.warmThumbnails();

      const { hit } = this.cards[index].player;
      if (moveFocus) (hit.disabled ? this.viewport : hit).focus({ preventScroll: true });
      const item = this.items[index];
      const title = item.title || item.category || "Video";
      this.announcement.textContent = `${index + 1}/${this.items.length} · ${title}`;
    }
    warmThumbnails() {
      for (const [i, { player }] of this.cards.entries()) {
        const offset = this.distance(i, this.index);
        const distance = Math.abs(offset);
        const ahead = Math.sign(offset) === this.lastDirection ? 1 : 0;
        player.setBufferPriority(this.nearViewport && distance <= 2 ? distance * 2 - ahead : Infinity);
        if (this.nearViewport && distance <= 3) player.prepareThumbnail(distance);
      }
    }
    settle(target) {
      const count = this.cards.length;
      const index = ((target % count) + count) % count;
      if (count <= 2) target = index;
      this.updateSelection(index);
      this.target = target;
      cancelAnimationFrame(this.motionFrame);
      const start = this.position;
      const change = target - start;
      if (!change || reduced.matches) {
        this.motionFrame = 0;
        this.viewport.classList.remove("is-moving");
        this.target = index;
        this.render(index);
        return;
      }

      const started = performance.now();
      this.viewport.classList.add("is-moving");
      const duration = Math.min(470, 200 + Math.abs(change) * 160);
      const animate = (now) => {
        const progress = Math.min(1, (now - started) / duration);
        if (progress < 1) {
          this.render(start + change * (1 - (1 - progress) ** 3));
          this.motionFrame = requestAnimationFrame(animate);
        } else {
          this.motionFrame = 0;
          this.viewport.classList.remove("is-moving");
          this.target = index;
          this.render(index);
        }
      };
      this.motionFrame = requestAnimationFrame(animate);
    }
    select(index) {
      if (this.index === index) return;
      this.settle(Math.round(this.position + this.distance(index, this.position)));
    }
    move(direction) {
      if (!this.drag?.moved) this.settle(this.target + direction);
    }
    onWheel(event) {
      const delta = event.deltaX || (event.shiftKey ? event.deltaY : 0);
      if (event.ctrlKey || !delta ||
          (!event.shiftKey && Math.abs(event.deltaY) >= Math.abs(delta))) return;
      event.preventDefault();
      clearTimeout(this.wheelTimer);
      this.wheelTimer = setTimeout(() => { this.wheelDelta = 0; }, 150);
      if (this.wheelDelta === null) return;
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? this.viewport.clientWidth : 1;
      this.wheelDelta += delta * unit;
      if (Math.abs(this.wheelDelta) >= 36) {
        this.move(Math.sign(this.wheelDelta));
        this.wheelDelta = null;
      }
    }
    startDrag(event) {
      if (!event.isPrimary || event.button !== 0 ||
          event.target.closest(".inline-control, .inline-seek, .inline-retry")) return;
      this.suppressClickUntil = 0;
      this.drag = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        offset: 0,
        moved: false,
      };
    }
    moveDrag(event) {
      const drag = this.drag;
      if (!drag || event.pointerId !== drag.id) return;
      const x = event.clientX - drag.x;
      if (!drag.moved) {
        const y = event.clientY - drag.y;
        if (Math.max(Math.abs(x), Math.abs(y)) < 8) return;
        if (Math.abs(y) > Math.abs(x)) {
          this.drag = null;
          return;
        }
        drag.moved = true;
        drag.origin = this.position;
        cancelAnimationFrame(this.motionFrame);
        this.motionFrame = 0;
        this.viewport.classList.add("is-dragging");
        this.viewport.setPointerCapture(drag.id);
        stopPlayback();
      }
      drag.offset = x;
      drag.position = drag.origin - x / this.step;
      if (this.cards.length === 2)
        drag.position = Math.max(0, Math.min(1, drag.position));
      if (!this.dragFrame) {
        this.dragFrame = requestAnimationFrame(() => {
          this.dragFrame = 0;
          this.render(drag.position);
        });
      }
    }
    endDrag(event, cancelled = false) {
      const drag = this.drag;
      if (!drag || event.pointerId !== drag.id) return;
      this.drag = null;
      if (!drag.moved) return;
      cancelAnimationFrame(this.dragFrame);
      this.dragFrame = 0;
      this.viewport.classList.remove("is-dragging");
      if (this.viewport.hasPointerCapture(drag.id))
        this.viewport.releasePointerCapture(drag.id);

      this.suppressClickUntil = performance.now() + 250;
      if (cancelled) {
        this.settle(this.target);
        return;
      }
      this.render(drag.position);
      const origin = Math.round(drag.origin);
      const threshold = Math.max(26, this.step * 0.18);
      let target = Math.round(drag.position);
      if (target === origin && Math.abs(drag.offset) >= threshold)
        target -= Math.sign(drag.offset);
      if (this.cards.length === 2) target = Math.max(0, Math.min(1, target));
      this.settle(target);
    }
  }
  function source(value) {
    const src = url(value);
    if (!src) return { type: "missing", src: "" };
    const u = new URL(src),
      host = u.hostname.toLowerCase(),
      parts = u.pathname.split("/").filter(Boolean);
    if (
      [
        "youtube.com",
        "www.youtube.com",
        "m.youtube.com",
        "youtu.be",
        "youtube-nocookie.com",
        "www.youtube-nocookie.com",
      ].includes(host)
    ) {
      const id =
        host === "youtu.be"
          ? parts[0]
          : u.searchParams.get("v") ||
            (["embed", "shorts", "live"].includes(parts[0]) ? parts[1] : "");
      if (id && /^[a-zA-Z0-9_-]{11}$/.test(id))
        return {
          type: "iframe",
          src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0`,
        };
    }
    if (["vimeo.com", "www.vimeo.com", "player.vimeo.com"].includes(host)) {
      const m = u.pathname.match(/(?:video\/)?(\d+)/);
      if (m)
        return {
          type: "iframe",
          src: `https://player.vimeo.com/video/${m[1]}?autoplay=1`,
        };
    }
    return {
      type: /\.(mp4|webm|ogg|ogv)$/i.test(u.pathname) ? "video" : "external",
      src,
    };
  }
  function clearStage() {
    stage.querySelectorAll("video").forEach((v) => {
      v.pause();
      v.removeAttribute("src");
      v.load();
    });
    stage.querySelectorAll("iframe").forEach((f) => (f.src = "about:blank"));
    stage.replaceChildren();
  }
  function fallback(message, src) {
    const box = el("div", "media-fallback");
    box.append(el("p", "", message));
    if (src) {
      const a = el("a", "button outline", "Mở video gốc");
      a.href = src;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      box.append(a);
    }
    stage.append(box);
  }
  function renderModal() {
    clearStage();
    const item = modalItems[modalIndex];
    document.getElementById("modal-title").textContent =
      item.title || item.category || "Tác phẩm";
    document.getElementById("modal-demo").hidden = !item.demo;
    document.getElementById("modal-note").textContent = item.demo
      ? "Minh họa chuyển động từ ảnh demo · Sẽ thay bằng tác phẩm thật."
      : "";
    document.getElementById("modal-prev").hidden = modalItems.length < 2;
    document.getElementById("modal-next").hidden = modalItems.length < 2;
    if (item.image) {
      const img = el("img");
      img.src = url(item.image);
      img.alt = item.title || item.category || "Ấn phẩm thiết kế";
      stage.append(img);
      dialog.dataset.format = "landscape";
      return;
    }
    const s = source(item.src);
    if (s.type === "video") {
      const v = el("video");
      v.controls = true;
      v.autoplay = true;
      v.loop = item.id === "intro";
      v.playsInline = true;
      v.preload = "metadata";
      v.muted = !!item.muted;
      if (item.startAt > 0) {
        v.addEventListener(
          "loadedmetadata",
          () => (v.currentTime = item.startAt),
          { once: true },
        );
      }
      v.src = s.src;
      v.addEventListener(
        "error",
        () =>
          fallback("Video chưa tải được. Bạn có thể thử mở bản gốc.", s.src),
        { once: true },
      );
      stage.append(v);
      v.play().catch(() => {});
    } else if (s.type === "iframe") {
      const f = el("iframe");
      f.src = s.src;
      f.title = item.title || item.category || "Video";
      f.allow = "autoplay; fullscreen; picture-in-picture; encrypted-media";
      f.allowFullscreen = true;
      f.referrerPolicy = "strict-origin-when-cross-origin";
      f.setAttribute("sandbox", "allow-scripts allow-same-origin allow-presentation allow-popups");
      stage.append(f);
    } else {
      const p = el("div", "poster");
      poster(p, item.poster);
      stage.append(p);
      fallback(
        s.src
          ? "Xem video đầy đủ tại nguồn gốc."
          : "Video sẽ được cập nhật sớm.",
        s.src,
      );
    }
  }
  function openMedia(items, index, format = "landscape") {
    if (!items?.length) return;
    previousFocus = document.activeElement;
    modalItems = items;
    modalIndex = index;
    stopPlayback();
    oldOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.dataset.format = format;
    if (!dialog.open) dialog.showModal();
    renderModal();
    dialog.querySelector(".modal-close").focus({ preventScroll: true });
  }
  function nextMedia(direction) {
    if (!modalItems.length) return;
    modalIndex =
      (modalIndex + direction + modalItems.length) % modalItems.length;
    renderModal();
  }
  document
    .getElementById("modal-prev")
    .addEventListener("click", () => nextMedia(-1));
  document
    .getElementById("modal-next")
    .addEventListener("click", () => nextMedia(1));
  dialog
    .querySelector(".modal-close")
    .addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (e) => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      dialog.close();
  });
  dialog.addEventListener("close", () => {
    clearStage();
    document.body.style.overflow = oldOverflow;
    if (previousFocus?.isConnected)
      previousFocus.focus({ preventScroll: true });
    modalItems = [];
    loadThumbnails();
    scheduleBuffering();
  });
  dialog.addEventListener("keydown", (e) => {
    if (
      !e.target.closest("video,iframe") &&
      ["ArrowLeft", "ArrowRight"].includes(e.key)
    ) {
      e.preventDefault();
      nextMedia(e.key === "ArrowRight" ? 1 : -1);
    }
  });
  function hero() {
    const item = data.intro;
    if (!item) return;
    const frame = el("div", "hero-screen");
    const caption = el("span", "hero-caption");
    const player = inlinePlayer(frame, item, "landscape");
    player.prepareThumbnail(-1);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([entry]) => {
        player.setBufferPriority(entry.isIntersecting ? -1 : Infinity);
      }, { rootMargin: "350px 0px" }).observe(frame);
    } else player.setBufferPriority(-1);
    caption.append(el("span", "", "VIDEO GIỚI THIỆU"));
    caption.append(el("small", "", "INTRO / SHOWREEL"));
    frame.append(caption);
    document.getElementById("hero-media").append(frame);
  }
  function designs() {
    const items = (data.designs || []).filter(Boolean);
    if (!items.length) return;
    document.getElementById("design-empty").hidden = true;
    document.getElementById("design-status").hidden = true;
    const grid = document.getElementById("design-grid");
    grid.hidden = false;
    items.forEach((item, index) => {
      const b = el("button", "design-card");
      b.type = "button";
      b.setAttribute(
        "aria-label",
        `Xem ${item.title || item.category || "thiết kế"}`,
      );
      b.setAttribute("aria-haspopup", "dialog");
      const img = el("img");
      img.src = url(item.image);
      img.alt = item.title || item.category || "Ấn phẩm thiết kế";
      img.loading = "lazy";
      img.decoding = "async";
      const caption = el(
        "span",
        "card-caption",
        item.category || item.title || "Thiết kế",
      );
      caption.append(icon("diagonal"));
      b.append(img, caption);
      b.addEventListener("click", () => openMedia(items, index));
      grid.append(b);
    });
  }
  function contact() {
    const c = data.contact || {},
      email = String(c.email || "").replace(/[\r\n]/g, "").trim();
    document.getElementById("email-link").href = `mailto:${encodeURIComponent(email).replace(/%40/gi, "@")}`;
    document.getElementById("email-display").textContent = email;
    if (c.zalo) document.getElementById("zalo-link").href = url(c.zalo);
    if (c.facebook)
      document.getElementById("facebook-link").href = url(c.facebook);
    if (typeof data.about === "string" && data.about) {
      const aboutElement = document.getElementById("about-text");
      const highlights =
        /((?:3 năm kinh nghiệm|đa thể loại|phóng sự|du lịch|phỏng vấn|video sản phẩm|Premiere Pro|CapCut|After Effects|Facebook|TikTok|quảng cáo \(Ads\)|đồng hành lâu dài))/g;
      aboutElement.replaceChildren(
        ...data.about.split(highlights).map((part, index) => {
          if (index % 2 === 0) return document.createTextNode(part);
          const emphasis = document.createElement("strong");
          emphasis.className = "accent";
          emphasis.textContent = part;
          return emphasis;
        }),
      );
    }
    document.getElementById("year").textContent = new Date().getFullYear();
    document
      .getElementById("copy-email")
      .addEventListener("click", async () => {
        const label = document.getElementById("email-display"),
          note = document.getElementById("copy-announcement");
        try {
          await navigator.clipboard.writeText(email);
          label.textContent = "Đã sao chép email";
          note.textContent = "Đã sao chép địa chỉ email.";
          setTimeout(() => (label.textContent = email), 2000);
        } catch {
          const range = document.createRange();
          range.selectNodeContents(label);
          const s = getSelection();
          s.removeAllRanges();
          s.addRange(range);
          note.textContent = "Địa chỉ email đã được chọn để bạn sao chép.";
        }
      });
  }
  function reveal() {
    if (reduced.matches || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries)
          if (e.isIntersecting) {
            e.target.classList.add("is-visible");
            observer.unobserve(e.target);
          }
      },
      { threshold: 0.08, rootMargin: "0px 0px 35px 0px" },
    );
    const belowFold = [...document.querySelectorAll("[data-reveal]")].filter(
      (n) => n.getBoundingClientRect().top >= window.innerHeight,
    );
    belowFold.forEach((n) => {
      n.classList.add("will-reveal");
      observer.observe(n);
    });
  }
  function navigation() {
    if (!("IntersectionObserver" in window)) return;
    const links = [...document.querySelectorAll(".nav-link")];
    const o = new IntersectionObserver(
      (entries) => {
        const shown = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (!shown.length) return;
        links.forEach((a) => {
          const active = a.hash === `#${shown[0].target.id}`;
          a.classList.toggle("is-active", active);
          if (active) a.setAttribute("aria-current", "location");
          else a.removeAttribute("aria-current");
        });
      },
      { rootMargin: "-95px 0px -40% 0px", threshold: [0, 0.1, 0.3, 0.6] },
    );
    links.forEach((a) => {
      const n = document.querySelector(a.hash);
      if (n) o.observe(n);
    });
  }
  function setupMenu() {
    const button = document.querySelector(".menu-toggle");
    const links = document.getElementById("primary-links");
    const header = document.querySelector(".header");
    if (!button || !links || !header) return;
    function closeMenu() {
      if (button.getAttribute("aria-expanded") === "false") return;
      button.setAttribute("aria-expanded", "false");
      button.setAttribute("aria-label", "Mở menu điều hướng");
      button.replaceChildren(icon("menu"));
      header.classList.remove("menu-open");
    }
    button.addEventListener("click", () => {
      const open = button.getAttribute("aria-expanded") !== "true";
      button.setAttribute("aria-expanded", String(open));
      button.setAttribute("aria-label", open ? "Đóng menu điều hướng" : "Mở menu điều hướng");
      button.replaceChildren(icon(open ? "close" : "menu"));
      header.classList.toggle("menu-open", open);
    });
    links.addEventListener("click", (event) => {
      if (event.target.closest("a")) closeMenu();
    });
    document.addEventListener("click", (event) => {
      if (!event.composedPath().includes(header)) closeMenu();
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && button.getAttribute("aria-expanded") === "true") {
        closeMenu();
        button.focus({ preventScroll: true });
      }
    });
    matchMedia("(min-width: 901px)").addEventListener("change", closeMenu);
    button.disabled = false;
  }
  function compactAbout() {
    const text = document.getElementById("about-text");
    if (!text) return;
    const button = el("button", "about-toggle", "Đọc thêm");
    button.type = "button";
    button.hidden = true;
    button.setAttribute("aria-controls", "about-text");
    button.setAttribute("aria-expanded", "false");
    text.after(button);
    let expanded = false;
    const small = matchMedia("(max-width: 640px)");
    function measure() {
      text.classList.toggle("is-collapsed", small.matches);
      const overflows = small.matches && text.scrollHeight > text.clientHeight + 1;
      text.classList.toggle("is-collapsed", overflows && !expanded);
      button.hidden = !overflows;
    }
    button.addEventListener("click", () => {
      expanded = !expanded;
      button.setAttribute("aria-expanded", String(expanded));
      button.textContent = expanded ? "Thu gọn" : "Đọc thêm";
      text.classList.toggle("is-collapsed", !expanded);
    });
    measure();
    document.fonts?.ready.then(measure);
    window.addEventListener("resize", measure, { passive: true });
  }
  document
    .querySelectorAll("[data-icon]")
    .forEach((n) => n.replaceWith(icon(n.dataset.icon)));
  setupTheme();
  setupMenu();
  const workNote = document.querySelector(".work-note");
  if (workNote) {
    const hoverHint = el("span", "hover-hint", "Rê chuột ở thẻ giữa để xem thử · ");
    workNote.replaceChildren(hoverHint, "Bấm video để phát từ đầu có tiếng");
  }
  hero();
  new Carousel(
    document.getElementById("portrait-carousel"),
    data.videos?.portrait,
    "portrait",
  );
  new Carousel(
    document.getElementById("landscape-carousel"),
    data.videos?.landscape,
    "landscape",
  );
  designs();
  contact();
  compactAbout();
  reveal();
  reduced.addEventListener("change", () => {
    if (reduced.matches) {
      document.querySelectorAll(".will-reveal").forEach((node) => node.classList.add("is-visible"));
      carousels.forEach((carousel) => carousel.suspend());
    }
  });
  navigation();
  page.dataset.appReady = "true";
  function suspendWork() {
    stopPlayback();
    if (dialog.open) dialog.close();
    for (const job of runningThumbnails) job.cancel?.();
    carousels.forEach((carousel) => carousel.suspend());
    scheduleBuffering(0);
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) suspendWork();
    else { scheduleBuffering(0); loadThumbnails(); }
  });
  window.addEventListener("pagehide", suspendWork);
  window.addEventListener("pageshow", () => scheduleBuffering(0));
  window.addEventListener("scroll", () => {
    if (!playerObserver && activePlayer && !activePlayer.expanded()) {
      const rect = activePlayer.frame.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > innerHeight) stopPlayback();
    }
    scheduleBuffering(120);
  }, { passive: true });
  window.addEventListener("resize", () => scheduleBuffering(120), { passive: true });
  const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  connection?.addEventListener("change", () => scheduleBuffering(0));
  window.addEventListener("blur", () => {
    if (activePlayer && !activePlayer.isManualPlayback() && !activePlayer.expanded()) stopPlayback();
  });
  function startBackground() {
    const begin = () => { backgroundReady = true; bufferVideos(); loadThumbnails(); };
    if ("requestIdleCallback" in window) requestIdleCallback(begin, { timeout: 1500 });
    else setTimeout(begin, 200);
  }
  if (document.readyState === "complete") startBackground();
  else window.addEventListener("load", startBackground, { once: true });
})();
