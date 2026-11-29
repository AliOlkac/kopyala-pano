// Paylaşım sayfasında, eklenti kuruluysa "Panoma ekle" butonu gösterir.
(function () {
  const slot = document.getElementById("kp-ext-slot");
  if (!slot) return;

  const btn = document.createElement("button");
  btn.className = "btn kp-cta";
  slot.replaceChildren(btn);

  async function refresh() {
    btn.disabled = false;
    const code = KPCodec.extractCode(location.hash);
    if (!code) {
      slot.hidden = true;
      return;
    }
    slot.hidden = false;
    try {
      const { items } = await KPCodec.decode(code);
      btn.textContent = `＋ Panoma ekle (${items.length})`;
    } catch {
      slot.hidden = true;
    }
  }

  btn.addEventListener("click", async () => {
    try {
      const { items: incoming } = await KPCodec.decode(location.hash);
      const { items = [] } = await chrome.storage.local.get("items");
      const exists = (x) => items.some((it) => it.text === x.text && (it.title || "") === x.title);
      const fresh = incoming.filter((x) => !exists(x));
      const base = Date.now();
      fresh.forEach((x, i) =>
        items.push({ id: crypto.randomUUID(), title: x.title, text: x.text, color: x.color || "", pinned: false, createdAt: base - i })
      );
      await chrome.storage.local.set({ items });
      btn.textContent = fresh.length
        ? `✓ ${fresh.length} kayıt panona eklendi`
        : "✓ Hepsi zaten panonda";
      btn.disabled = true;
    } catch {
      btn.textContent = "Eklenemedi";
    }
  });

  window.addEventListener("hashchange", refresh);
  refresh();
})();
