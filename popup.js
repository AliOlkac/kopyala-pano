const $ = (id) => document.getElementById(id);
const listEl = $("list");
const emptyEl = $("empty");
const form = $("addForm");
const titleInput = $("titleInput");
const textInput = $("textInput");
const searchInput = $("search");
const saveBtn = $("saveBtn");
const cancelEditBtn = $("cancelEditBtn");

let items = [];
let editingId = null;

async function load() {
  const data = await chrome.storage.local.get("items");
  items = data.items || [];
  render();
}

async function persist() {
  await chrome.storage.local.set({ items });
}

function sorted(list) {
  return [...list].sort((a, b) => (b.pinned - a.pinned) || (b.createdAt - a.createdAt));
}

function render() {
  const q = searchInput.value.trim().toLocaleLowerCase("tr");
  const visible = sorted(items).filter((it) =>
    !q || it.text.toLocaleLowerCase("tr").includes(q) || (it.title || "").toLocaleLowerCase("tr").includes(q)
  );

  listEl.replaceChildren();
  emptyEl.hidden = items.length > 0;

  for (const it of visible) {
    const li = document.createElement("li");
    li.className = "item" + (it.pinned ? " pinned" : "");

    const copyBtn = document.createElement("button");
    copyBtn.className = "copy-area";
    copyBtn.title = "Kopyalamak için tıkla";
    if (it.title) {
      const t = document.createElement("span");
      t.className = "item-title";
      t.textContent = it.title;
      copyBtn.append(t);
    }
    const body = document.createElement("span");
    body.className = "item-text";
    body.textContent = it.text;
    copyBtn.append(body);
    copyBtn.addEventListener("click", () => copy(it, copyBtn));

    const actions = document.createElement("div");
    actions.className = "item-actions";
    actions.append(
      actionBtn(it.pinned ? "★" : "☆", it.pinned ? "Sabitlemeyi kaldır" : "Sabitle", () => togglePin(it.id)),
      actionBtn("✎", "Düzenle", () => startEdit(it)),
      actionBtn("🗑", "Sil", () => remove(it.id), "delete")
    );

    li.append(copyBtn, actions);
    listEl.append(li);
  }
}

function actionBtn(label, title, onClick, extraClass = "") {
  const b = document.createElement("button");
  b.className = "icon-btn " + extraClass;
  b.textContent = label;
  b.title = title;
  b.addEventListener("click", onClick);
  return b;
}

async function copy(it, el) {
  try {
    await navigator.clipboard.writeText(it.text);
    el.classList.add("copied");
    setTimeout(() => el.classList.remove("copied"), 600);
    toast("Kopyalandı ✓");
  } catch {
    toast("Kopyalanamadı", true);
  }
}

let toastTimer;
function toast(msg, error = false) {
  const t = $("toast");
  t.textContent = msg;
  t.style.background = error ? "var(--danger)" : "var(--success)";
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.hidden = true), 1200);
}

async function togglePin(id) {
  const it = items.find((x) => x.id === id);
  if (!it) return;
  it.pinned = !it.pinned;
  await persist();
  render();
}

async function remove(id) {
  items = items.filter((x) => x.id !== id);
  if (editingId === id) resetForm();
  await persist();
  render();
}

function startEdit(it) {
  editingId = it.id;
  titleInput.value = it.title || "";
  textInput.value = it.text;
  saveBtn.textContent = "Güncelle";
  cancelEditBtn.hidden = false;
  textInput.focus();
}

function resetForm() {
  editingId = null;
  form.reset();
  saveBtn.textContent = "Kaydet";
  cancelEditBtn.hidden = true;
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const text = textInput.value;
  if (!text.trim()) return;
  const title = titleInput.value.trim();

  if (editingId) {
    const it = items.find((x) => x.id === editingId);
    if (it) { it.text = text; it.title = title; }
    toast("Güncellendi ✓");
  } else {
    items.push({ id: crypto.randomUUID(), title, text, pinned: false, createdAt: Date.now() });
    toast("Kaydedildi ✓");
  }
  resetForm();
  await persist();
  render();
});

// Ctrl/Cmd + Enter ile kaydet
textInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) form.requestSubmit();
});

cancelEditBtn.addEventListener("click", resetForm);
searchInput.addEventListener("input", render);

$("pasteBtn").addEventListener("click", async () => {
  try {
    textInput.value = await navigator.clipboard.readText();
    textInput.focus();
  } catch {
    toast("Panoya erişilemedi", true);
  }
});

$("exportBtn").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(items, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "kopyala-pano-yedek.json";
  a.click();
  URL.revokeObjectURL(a.href);
});

$("importBtn").addEventListener("click", () => $("importFile").click());
$("importFile").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (!Array.isArray(data)) throw new Error();
    const known = new Set(items.map((x) => x.id));
    for (const d of data) {
      if (typeof d?.text !== "string") continue;
      const id = typeof d.id === "string" && !known.has(d.id) ? d.id : crypto.randomUUID();
      items.push({ id, title: String(d.title || ""), text: d.text, pinned: !!d.pinned, createdAt: Number(d.createdAt) || Date.now() });
      known.add(id);
    }
    await persist();
    render();
    toast("İçe aktarıldı ✓");
  } catch {
    toast("Geçersiz dosya", true);
  }
  e.target.value = "";
});

// Sağ tık ile eklenenler popup açıkken de görünsün
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.items) {
    items = changes.items.newValue || [];
    render();
  }
});

load();
