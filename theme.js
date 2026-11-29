// Tema, sayfa çizilmeden önce uygulanır (yanıp sönmeyi önler).
(function () {
  let pref = "auto";
  try { pref = localStorage.getItem("kp-theme") || "auto"; } catch {}
  const mq = matchMedia("(prefers-color-scheme: dark)");
  const apply = () => {
    document.documentElement.dataset.theme = pref === "auto" ? (mq.matches ? "dark" : "light") : pref;
  };
  apply();
  mq.addEventListener("change", apply);
  self.KPTheme = {
    get: () => pref,
    set(value) {
      pref = value;
      try { localStorage.setItem("kp-theme", value); } catch {}
      apply();
    }
  };
})();
