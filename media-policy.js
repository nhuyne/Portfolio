/* Ngân sách MP4. Trình duyệt vẫn quyết định lượng tải trước thực tế. */
(() => {
  "use strict";
  function read() {
    const c = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    const type = c?.effectiveType || "";
    const slow = /(^|-)2g$/.test(type) || type === "3g" ||
      (c?.downlink > 0 && c.downlink < 1.5) || c?.rtt > 450;
    const small = innerWidth <= 640 || navigator.deviceMemory <= 4 || navigator.hardwareConcurrency <= 4;
    if (c?.saveData) return { capacity: 1, concurrency: 1, seconds: 2, preview: false, automatic: false, thumbnails: 1 };
    if (slow) return { capacity: 2, concurrency: 1, seconds: 3, preview: false, automatic: true, thumbnails: 1 };
    if (small || !c) return { capacity: 3, concurrency: 1, seconds: 5, preview: true, automatic: true, thumbnails: 2 };
    return { capacity: 5, concurrency: 2, seconds: 8, preview: true, automatic: true, thumbnails: 2 };
  }
  window.EVANS_MEDIA_POLICY = Object.freeze({ read });
})();
