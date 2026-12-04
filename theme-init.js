(() => {
  "use strict";
  try {
    const theme = localStorage.getItem("evans-theme");
    document.documentElement.dataset.theme = theme === "light" ? "light" : "dark";
  } catch {
    document.documentElement.dataset.theme = "dark";
  }
})();
