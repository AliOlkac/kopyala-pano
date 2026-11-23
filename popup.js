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
let shareMode = false;
const selected = new Set();
let received = []; // içe alma önizlemesi

async function load() {
  const data = await chrome.storage.local.get("items");
  items = data.items || [];
  render();
}

async function persist() {
  await chrome.storage.local.set({ items });
}

function newItem(title, text) {
  return { id: crypto.randomUUID(), title, text, pinned: false, createdAt: Date.now() };
}

function sorted(list) {
  return [...list].sort((a, b) => (b.pinned - a.pinned) || (b.createdAt - a.createdAt));
}

function visibleItems() {
  const q = searchInput.value.trim().toLocaleLowerCase("tr");
  return sorted(items).filter((it) =>
    !q || it.text.toLocaleLowerCase("tr").includes(q) || (it.title || "").toLocaleLowerCase("tr").includes(q)
  );
}

function render() {
  listEl.replaceChildren();
  emptyEl.hidden = items.length > 0;
  document.body.classList.toggle("share-mode", shareMode);

  for (const it of visibleItems()) {
    const li = document.createElement("li");
    li.className = "item" + (it.pinned ? " pinned" : "") + (selected.has(it.id) ? " selected" : "");

    const main = document.createElement("button");
    main.className = "copy-area";
    main.title = shareMode ? "Seçmek için tıkla" : "Kopyalamak için tıkla";

    if (shareMode) {
      const cb = document.createElement("span");
      cb.className = "check";
      cb.textContent = selected.has(it.id) ? "☑" : "☐";
      main.append(cb);
    }
    const content = document.createElement("span");
    content.className = "content";
    if (it.title) {
      const t = document.createElement("span");
      t.className = "item-title";
      t.textContent = it.title;
      content.append(t);
    }
    const body = document.createElement("span");
    body.className = "item-text";
    body.textContent = it.text;
    content.append(body);
    main.append(content);

    main.addEventListener("click", () => (shareMode ? toggleSelect(it.id) : copy(it.text, main)));
    li.append(main);

    if (!shareMode) {
      const actions = document.createElement("div");
      actions.className = "item-actions";
      actions.append(
        actionBtn(it.pinned ? "★" : "☆", it.pinned ? "Sabitlemeyi kaldır" : "Sabitle", () => togglePin(it.id)),
        actionBtn("🔗", "Bu kaydı paylaş (link kopyalanır)", () => shareSingle(it)),
        actionBtn("✎", "Düzenle", () => startEdit(it)),
        actionBtn("🗑", "Sil", () => remove(it.id), "delete")
      );
      li.append(actions);
    }
    listEl.append(li);
  }
  updateShareButton();
}

function actionBtn(label, title, onClick, extraClass = "") {
  const b = document.createElement("button");
  b.className = "icon-btn " + extraClass;
  b.textContent = label;
  b.title = title;
  b.addEventListener("click", onClick);
  return b;
}

async function copy(text, el, msg = "Kopyalandı ✓") {
  try {
    await navigator.clipboard.writeText(text);
    if (el) {
      el.classList.add("copied");
      setTimeout(() => el.classList.remove("copied"), 600);
    }
    toast(msg);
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
  toastTimer = setTimeout(() => (t.hidden = true), 1400);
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
  selected.delete(id);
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
    items.push(newItem(title, text));
    toast("Kaydedildi ✓");
  }
  resetForm();
  await persist();
  render();
});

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

/* ---------- Paylaşma ---------- */

function setShareMode(on) {
  shareMode = on;
  selected.clear();
  $("sharePanel").hidden = !on;
  $("shareResult").hidden = true;
  form.hidden = on;
  if (on) closeReceive();
  render();
}

function toggleSelect(id) {
  selected.has(id) ? selected.delete(id) : selected.add(id);
  $("shareResult").hidden = true;
  render();
}

function updateShareButton() {
  const btn = $("createLinkBtn");
  btn.textContent = `Link oluştur (${selected.size})`;
  btn.disabled = selected.size === 0;
}

$("shareModeBtn").addEventListener("click", () => setShareMode(!shareMode));
$("shareCloseBtn").addEventListener("click", () => setShareMode(false));

$("selectAllBtn").addEventListener("click", () => {
  const vis = visibleItems();
  const allSelected = vis.every((it) => selected.has(it.id));
  for (const it of vis) allSelected ? selected.delete(it.id) : selected.add(it.id);
  $("shareResult").hidden = true;
  render();
});

$("createLinkBtn").addEventListener("click", async () => {
  const chosen = sorted(items).filter((it) => selected.has(it.id));
  if (!chosen.length) return;
  const code = await KPCodec.encode(chosen, $("shareName").value.trim());
  const link = KPCodec.linkFor(code);
  $("shareLink").value = link;
  $("shareCode").value = code;
  $("shareResult").hidden = false;
  copy(link, null, "Link kopyalandı ✓");
});

$("copyLinkBtn").addEventListener("click", () => copy($("shareLink").value, null, "Link kopyalandı ✓"));
$("copyCodeBtn").addEventListener("click", () => copy($("shareCode").value, null, "Kod kopyalandı ✓"));
for (const id of ["shareLink", "shareCode"]) $(id).addEventListener("focus", (e) => e.target.select());

async function shareSingle(it) {
  const code = await KPCodec.encode([it], it.title || "");
  copy(KPCodec.linkFor(code), null, "Paylaşım linki kopyalandı ✓");
}

/* ---------- İçe alma ---------- */

function openReceive() {
  if (shareMode) setShareMode(false);
  $("receivePanel").hidden = false;
  $("receiveInput").focus();
}

function closeReceive() {
  $("receivePanel").hidden = true;
  $("receivePreview").hidden = true;
  $("receiveInput").value = "";
  received = [];
}

$("receiveBtn").addEventListener("click", () => ($("receivePanel").hidden ? openReceive() : closeReceive()));
$("receiveCloseBtn").addEventListener("click", closeReceive);

$("receivePasteBtn").addEventListener("click", async () => {
  try {
    $("receiveInput").value = await navigator.clipboard.readText();
    preview();
  } catch {
    toast("Panoya erişilemedi", true);
  }
});
$("previewBtn").addEventListener("click", preview);

async function preview() {
  try {
    const { name, items: list } = await KPCodec.decode($("receiveInput").value);
    if (!list.length) throw new Error("Paylaşımda kayıt yok");
    received = list.map((x) => ({ ...x, checked: !isDuplicate(x), dup: isDuplicate(x) }));
    $("receiveTitle").textContent = `${name ? `“${name}” — ` : ""}${list.length} kayıt`;
    renderReceived();
    $("receivePreview").hidden = false;
  } catch (err) {
    $("receivePreview").hidden = true;
    toast(err.message || "Geçersiz kod", true);
  }
}

function isDuplicate(x) {
  return items.some((it) => it.text === x.text && (it.title || "") === x.title);
}

function renderReceived() {
  const ul = $("receiveList");
  ul.replaceChildren();
  received.forEach((x, i) => {
    const li = document.createElement("li");
    const label = document.createElement("label");
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = x.checked;
    cb.addEventListener("change", () => (received[i].checked = cb.checked));
    const span = document.createElement("span");
    span.textContent = (x.title ? x.title + ": " : "") + x.text + (x.dup ? "  (zaten var)" : "");
    label.append(cb, span);
    li.append(label);
    ul.append(li);
  });
}

$("addReceivedBtn").addEventListener("click", async () => {
  const toAdd = received.filter((x) => x.checked);
  if (!toAdd.length) return toast("Hiçbir kayıt seçilmedi", true);
  const base = Date.now();
  toAdd.forEach((x, i) => items.push({ ...newItem(x.title, x.text), createdAt: base - i }));
  await persist();
  closeReceive();
  render();
  toast(`${toAdd.length} kayıt eklendi ✓`);
});

/* ---------- Yedek (JSON) ---------- */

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

// Sağ tık ya da paylaşım sayfasından eklenenler popup açıkken de görünsün
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.items) {
    items = changes.items.newValue || [];
    render();
  }
});

load();
