/* Apply the saved appearance before the stylesheet paints the first screen. */
(() => {
  "use strict";
  const key = "aion2.folio.theme";
  const system = window.matchMedia("(prefers-color-scheme: dark)");
  let preference, toggle;
  try { preference = localStorage.getItem(key); } catch { /* Use the system preference. */ }

  function apply() {
    const dark = preference === "dark" || (preference !== "light" && system.matches);
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    if (toggle) {
      toggle.checked = dark;
      document.querySelector('meta[name="theme-color"]').content =
        getComputedStyle(document.documentElement).getPropertyValue("--paper").trim();
    }
  }
  apply();
  system.addEventListener("change", apply);
  window.addEventListener("storage", event => {
    if (event.key === key || event.key === null) {
      preference = event.newValue;
      apply();
    }
  });
  document.addEventListener("DOMContentLoaded", () => {
    toggle = document.getElementById("dark-mode");
    apply();
    toggle.addEventListener("change", () => {
      preference = toggle.checked ? "dark" : "light";
      apply();
      try { localStorage.setItem(key, preference); } catch { /* Keep this window's choice. */ }
    });
  });
})();
