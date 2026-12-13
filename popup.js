const $ = (id) => document.getElementById(id);
const COLORS = KPCodec.COLORS;
const COLOR_NAMES = { violet: "Mor", blue: "Mavi", teal: "Turkuaz", green: "Yeşil", amber: "Sarı", rose: "Pembe" };

const listEl = $("list");
const scrollEl = $("scroll");
const searchInput = $("search");
const form = $("addForm");
const titleInput = $("titleInput");
const textInput = $("textInput");

let items = [];
let visible = [];
let activeId = null;
let editingId = null;
let composeColor = "";
let selecting = false;
const selected = new Set();
let received = [];
let receivedBoard = false; // yapıştırılan kod panonun tamamı mı?
let replaceMode = true;    // pano kodunda varsayılan: eskileri sil
let openSheet = null;
let firstRender = true;

/* ---------- Yardımcılar ---------- */

function icon(name) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "ic");
  const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
  use.setAttribute("href", "#i-" + name);
  svg.append(use);
  return svg;
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

const lower = (s) => s.toLocaleLowerCase("tr");

async function persist() {
  await chrome.storage.local.set({ items });
}

function newItem(title, text, color = "") {
  return { id: crypto.randomUUID(), title, text, color, pinned: false, createdAt: Date.now() };
}

let toastTimer;
function toast(msg, { error = false, action = null, duration = 1600 } = {}) {
  const t = $("toast");
  $("toastMsg").textContent = msg;
  const btn = $("toastAction");
  btn.hidden = !action;
  if (action) {
    btn.textContent = action.label;
    btn.onclick = () => { action.run(); t.classList.remove("show"); };
  }
  t.classList.toggle("error", error);
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), action ? 4500 : duration);
}

async function writeClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    toast("Kopyalanamadı", { error: true });
    return false;
  }
}

/* ---------- Liste ---------- */

function query() {
  return searchInput.value.trim();
}

function computeVisible() {
  const q = lower(query());
  const sorted = [...items].sort((a, b) => (b.pinned - a.pinned) || (b.createdAt - a.createdAt));
  visible = q ? sorted.filter((it) => lower(it.text).includes(q) || lower(it.title || "").includes(q)) : sorted;
}

// Eşleşen kısmı vurgular; eşleşme önizlemenin dışındaysa önizlemeyi oraya kaydırır.
function highlight(node, text, q, shift = false) {
  node.textContent = "";
  if (!q) return node.append(text);
  let idx = lower(text).indexOf(lower(q));
  if (idx < 0 || lower(text).length !== text.length) return node.append(text);
  if (shift && idx > 70) {
    const start = idx - 28;
    text = "…" + text.slice(start);
    idx = idx - start + 1;
  }
  node.append(text.slice(0, idx), el("mark", "", text.slice(idx, idx + q.length)), text.slice(idx + q.length));
}

function toolBtn(name, tip, onClick, className = "") {
  const b = el("button", className);
  b.type = "button";
  b.title = tip;
  b.tabIndex = -1;
  b.append(icon(name));
  b.addEventListener("click", (e) => { e.stopPropagation(); onClick(); });
  return b;
}

function cardEl(it, i) {
  const q = query();
  const card = el("div", "card");
  card.dataset.id = it.id;
  card.style.setProperty("--i", Math.min(i, 12));
  if (it.color) card.dataset.color = it.color;
  if (!it.title) card.classList.add("untitled");
  if (it.id === activeId) card.classList.add("active");
  if (selected.has(it.id)) card.classList.add("selected");

  if (selecting) {
    const tick = el("span", "tick");
    tick.append(icon("check"));
    card.append(tick);
  } else {
    card.append(el("span", "stripe"));
  }

  const body = el("div", "card-body");
  if (it.title) {
    const title = el("div", "card-title");
    if (it.pinned) title.append(icon("star"));
    const span = el("span");
    highlight(span, it.title, q);
    title.append(span);
    body.append(title);
  }
  const text = el("div", "card-text");
  highlight(text, it.text, q, true);
  body.append(text);
  card.append(body);

  if (!selecting) {
    const tools = el("div", "card-tools");
    tools.append(
      toolBtn("star", it.pinned ? "Sabitlemeyi kaldır" : "Sabitle", () => togglePin(it.id), it.pinned ? "on" : ""),
      toolBtn("link", "Paylaşım linkini kopyala", () => shareSingle(it)),
      toolBtn("pencil", "Düzenle", () => openCompose(it)),
      toolBtn("trash", "Sil", () => remove(it.id), "danger")
    );
    const badge = el("div", "badge");
    badge.append(icon("check"), "Kopyalandı");
    card.append(tools, badge);
  }

  card.addEventListener("click", () => (selecting ? toggleSelect(it.id) : copyItem(it.id)));
  card.addEventListener("mousemove", () => setActive(it.id, false));
  return card;
}

function render() {
  computeVisible();
  if (!visible.some((it) => it.id === activeId)) activeId = visible[0]?.id ?? null;

  listEl.replaceChildren();
  listEl.classList.toggle("intro", firstRender);
  document.body.classList.toggle("selecting", selecting);

  const q = query();
  const pinned = visible.filter((it) => it.pinned);
  const rest = visible.filter((it) => !it.pinned);
  let i = 0;
  const addSection = (label, withStar) => {
    const s = el("div", "section");
    if (withStar) s.append(icon("star"));
    s.append(label);
    listEl.append(s);
  };
  if (pinned.length && !q) addSection("Sabitlenenler", true);
  for (const it of pinned) listEl.append(cardEl(it, i++));
  if (pinned.length && rest.length && !q) addSection("Tümü");
  for (const it of rest) listEl.append(cardEl(it, i++));

  $("empty").hidden = items.length > 0;
  $("noResult").hidden = !(items.length > 0 && visible.length === 0);
  $("noResultQuery").textContent = q;
  $("clearSearch").hidden = !searchInput.value;
  $("count").textContent = q
    ? `${visible.length} / ${items.length} kayıt`
    : items.length ? `${items.length} kayıt` : "Tek tıkla kopyala";
  updateSelectBar();

  if (firstRender) {
    firstRender = false;
    setTimeout(() => listEl.classList.remove("intro"), 900);
  }
}

function setActive(id, scroll = true) {
  if (id === activeId) return;
  activeId = id;
  for (const card of listEl.querySelectorAll(".card")) {
    const on = card.dataset.id === id;
    card.classList.toggle("active", on);
    if (on && scroll) card.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
}

function moveActive(delta) {
  if (!visible.length) return;
  const idx = visible.findIndex((it) => it.id === activeId);
  const next = Math.max(0, Math.min(visible.length - 1, idx + delta));
  setActive(visible[next].id);
}

async function copyItem(id) {
  const it = items.find((x) => x.id === id);
  if (!it || !(await writeClipboard(it.text))) return;
  const card = listEl.querySelector(`.card[data-id="${id}"]`);
  if (!card) return;
  card.classList.remove("copied");
  void card.offsetWidth; // animasyonu yeniden başlat
  card.classList.add("copied");
  setTimeout(() => card.classList.remove("copied"), 1300);
}

async function togglePin(id) {
  const it = items.find((x) => x.id === id);
  if (!it) return;
  it.pinned = !it.pinned;
  await persist();
  render();
}

async function remove(id) {
  const idx = items.findIndex((x) => x.id === id);
  if (idx < 0) return;
  const [gone] = items.splice(idx, 1);
  selected.delete(id);
  await persist();
  render();
  toast("Kayıt silindi", {
    action: {
      label: "Geri al",
      run: async () => {
        items.splice(Math.min(idx, items.length), 0, gone);
        await persist();
        render();
      }
    }
  });
}

/* ---------- Alt sayfalar ---------- */

function showSheet(id) {
  closeMenu();
  if (openSheet && openSheet !== id) hideSheet(false);
  openSheet = id;
  const sheet = $(id);
  sheet.inert = false;
  sheet.classList.add("open");
  $("backdrop").classList.add("show");
}

function hideSheet(refocus = true) {
  if (!openSheet) return;
  const sheet = $(openSheet);
  sheet.classList.remove("open");
  sheet.inert = true;
  openSheet = null;
  $("backdrop").classList.remove("show");
  if (refocus) searchInput.focus();
}

$("backdrop").addEventListener("click", () => hideSheet());
for (const b of document.querySelectorAll("[data-close]")) b.addEventListener("click", () => hideSheet());

/* ---------- Yeni / düzenle ---------- */

function buildColorPicker() {
  const wrap = $("colorPicker");
  for (const c of ["", ...COLORS]) {
    const b = el("button");
    b.type = "button";
    b.setAttribute("role", "radio");
    b.title = c ? COLOR_NAMES[c] : "Renksiz";
    if (c) b.dataset.color = c;
    b.addEventListener("click", () => setComposeColor(c));
    wrap.append(b);
  }
}

function setComposeColor(c) {
  composeColor = c;
  for (const b of $("colorPicker").children) {
    b.setAttribute("aria-checked", String((b.dataset.color || "") === c));
  }
}

function openCompose(it = null, presetText = "") {
  editingId = it ? it.id : null;
  $("composeTitle").textContent = it ? "Kaydı düzenle" : "Yeni kayıt";
  $("saveBtn").firstChild.textContent = it ? "Güncelle " : "Kaydet ";
  titleInput.value = it ? it.title || "" : "";
  textInput.value = it ? it.text : presetText;
  setComposeColor(it ? it.color || "" : "");
  showSheet("composeSheet");
  setTimeout(() => (it || presetText ? textInput : titleInput).focus({ preventScroll: true }), 60);
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const text = textInput.value;
  if (!text.trim()) return;
  const title = titleInput.value.trim();
  let id = editingId;

  if (editingId) {
    const it = items.find((x) => x.id === editingId);
    if (it) Object.assign(it, { text, title, color: composeColor });
  } else {
    const it = newItem(title, text, composeColor);
    id = it.id;
    items.push(it);
    searchInput.value = "";
  }
  await persist();
  hideSheet();
  activeId = id;
  render();
  listEl.querySelector(".card.active")?.scrollIntoView({ block: "nearest" });
  toast(editingId ? "Güncellendi" : "Kaydedildi");
  editingId = null;
});

form.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) form.requestSubmit();
});

$("pasteBtn").addEventListener("click", async () => {
  try {
    textInput.value = await navigator.clipboard.readText();
    textInput.focus();
  } catch {
    toast("Panoya erişilemedi", { error: true });
  }
});

$("newBtn").addEventListener("click", () => openCompose());
$("saveQueryBtn").addEventListener("click", () => openCompose(null, query()));

/* ---------- Paylaşma ---------- */

function setSelecting(on) {
  selecting = on;
  selected.clear();
  $("mainBar").hidden = on;
  $("selectBar").hidden = !on;
  $("shareModeBtn").classList.toggle("active", on);
  render();
}

function toggleSelect(id) {
  selected.has(id) ? selected.delete(id) : selected.add(id);
  listEl.querySelector(`.card[data-id="${id}"]`)?.classList.toggle("selected", selected.has(id));
  updateSelectBar();
}

function updateSelectBar() {
  $("selectCount").textContent = `${selected.size} seçildi`;
  $("createLinkBtn").disabled = selected.size === 0;
  const all = visible.length > 0 && visible.every((it) => selected.has(it.id));
  $("selectAllBtn").textContent = all ? "Seçimi kaldır" : "Tümünü seç";
}

$("shareModeBtn").addEventListener("click", () => {
  if (!items.length) return toast("Önce bir kayıt ekle");
  hideSheet(false);
  setSelecting(!selecting);
});
$("cancelSelectBtn").addEventListener("click", () => setSelecting(false));
$("selectAllBtn").addEventListener("click", () => {
  const all = visible.every((it) => selected.has(it.id));
  for (const it of visible) all ? selected.delete(it.id) : selected.add(it.id);
  render();
});

let qrLoading;
function loadQR() {
  return (qrLoading ||= new Promise((resolve, reject) => {
    const sc = document.createElement("script");
    sc.src = "vendor/qrcode.js";
    sc.onload = resolve;
    sc.onerror = reject;
    document.head.append(sc);
  }));
}

async function renderQR(text) {
  const box = $("qr");
  try { await loadQR(); } catch { box.textContent = "QR oluşturulamadı"; return; }
  box.replaceChildren();
  if (text.length > 1400) {
    box.textContent = "QR için çok uzun — linki kullan";
    return;
  }
  const qr = qrcode(0, "L");
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  let d = "";
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (qr.isDark(r, c)) d += `M${c + 0.06} ${r + 0.06}h.88v.88h-.88z`;
    }
  }
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", `0 0 ${n} ${n}`);
  const path = document.createElementNS(NS, "path");
  path.setAttribute("d", d);
  path.setAttribute("fill", "#16141f");
  svg.append(path);
  box.append(svg);
}

let shareItems = [];
async function refreshShare() {
  const code = await KPCodec.encode(shareItems, $("shareName").value.trim());
  const link = KPCodec.linkFor(code);
  $("shareLink").value = link;
  $("shareLink").dataset.code = code;
  renderQR(link);
}

$("createLinkBtn").addEventListener("click", async () => {
  shareItems = visibleOrder().filter((it) => selected.has(it.id));
  if (!shareItems.length) return;
  $("shareName").value = "";
  $("shareInfo").textContent = `${shareItems.length} kayıt bu linkin içinde. Telefonla açmak için QR kodu tarat.`;
  await refreshShare();
  showSheet("shareSheet");
});

function visibleOrder() {
  return [...items].sort((a, b) => (b.pinned - a.pinned) || (b.createdAt - a.createdAt));
}

let shareNameTimer;
$("shareName").addEventListener("input", () => {
  clearTimeout(shareNameTimer);
  shareNameTimer = setTimeout(refreshShare, 180);
});

function flashButton(btn, label) {
  const original = btn.dataset.label || btn.textContent;
  btn.dataset.label = original;
  btn.replaceChildren(icon("check"), label);
  clearTimeout(btn._t);
  btn._t = setTimeout(() => {
    btn.textContent = original;
    if (btn.id === "copyCodeBtn") btn.prepend(icon("copy"));
  }, 1500);
}

$("copyLinkBtn").addEventListener("click", async () => {
  clearTimeout(shareNameTimer);
  await refreshShare();
  if (await writeClipboard($("shareLink").value)) flashButton($("copyLinkBtn"), "Kopyalandı");
});
$("copyCodeBtn").addEventListener("click", async () => {
  clearTimeout(shareNameTimer);
  await refreshShare();
  if (await writeClipboard($("shareLink").dataset.code)) flashButton($("copyCodeBtn"), "Kod kopyalandı");
});
$("shareLink").addEventListener("focus", (e) => e.target.select());

async function shareSingle(it) {
  const code = await KPCodec.encode([it], it.title || "");
  if (await writeClipboard(KPCodec.linkFor(code))) toast("Paylaşım linki kopyalandı");
}

/* ---------- İçe alma ---------- */

function openReceive() {
  if (selecting) setSelecting(false);
  $("receiveInput").value = "";
  $("receivePreview").hidden = true;
  $("receiveError").hidden = true;
  received = [];
  showSheet("receiveSheet");
  setTimeout(() => $("receiveInput").focus({ preventScroll: true }), 60);
}

$("receiveBtn").addEventListener("click", openReceive);
$("receiveInput").addEventListener("input", preview);
$("receivePasteBtn").addEventListener("click", async () => {
  try {
    $("receiveInput").value = await navigator.clipboard.readText();
    preview();
  } catch {
    toast("Panoya erişilemedi", { error: true });
  }
});

const isDuplicate = (x) => items.some((it) => it.text === x.text && (it.title || "") === x.title);
const replacing = () => receivedBoard && replaceMode;

async function preview() {
  const raw = $("receiveInput").value.trim();
  const err = $("receiveError");
  err.hidden = true;
  $("receivePreview").hidden = true;
  if (!raw) return;
  try {
    const { name, items: list, board } = await KPCodec.decode(raw);
    if (!list.length) throw new Error("Bu kodda kayıt yok.");
    receivedBoard = board;
    replaceMode = true;
    received = list.map((x) => ({ ...x, dup: isDuplicate(x) }));
    $("receiveTitle").textContent = board
      ? `Pano kodu · ${list.length} kayıt`
      : `${name ? name + " · " : ""}${list.length} kayıt`;
    $("replaceBox").hidden = !board || items.length === 0;
    resetChecks();
    $("receivePreview").hidden = false;
  } catch (e) {
    err.textContent = KPCodec.extractCode(raw)
      ? "Kod bozuk ya da eksik kopyalanmış."
      : "Burada bir pano kodu ya da paylaşım linki göremedim.";
    err.hidden = false;
  }
}

// Eskiler silinecekse hepsi gelir; korunacaksa zaten olanlar işaretsiz başlar.
function resetChecks() {
  for (const x of received) x.checked = replacing() || !x.dup;
  for (const b of $("replaceSeg").children) b.classList.toggle("on", (b.dataset.replace === "1") === replaceMode);
  $("replaceNote").textContent = replaceMode
    ? `Panondaki ${items.length} kayıt silinecek, yerine bu kayıtlar gelecek.`
    : "Mevcut kayıtların durur, bunlar üzerine eklenir.";
  renderReceived();
}

for (const b of $("replaceSeg").children) {
  b.addEventListener("click", () => {
    replaceMode = b.dataset.replace === "1";
    resetChecks();
  });
}

function renderReceived() {
  const box = $("receiveList");
  box.replaceChildren();
  received.forEach((x) => {
    const row = el("div", "receive-item" + (x.checked ? " selected" : ""));
    if (x.color) row.dataset.color = x.color;
    const tick = el("span", "tick");
    tick.append(icon("check"));
    const info = el("div");
    if (x.title) info.append(el("b", "", x.title));
    info.append(el("span", "t", x.text.replace(/\s+/g, " ")));
    row.append(tick, info);
    if (x.dup && !replacing()) row.append(el("em", "", "zaten var"));
    row.addEventListener("click", () => {
      x.checked = !x.checked;
      row.classList.toggle("selected", x.checked);
      updateReceiveButton();
    });
    box.append(row);
  });
  updateReceiveButton();
}

function updateReceiveButton() {
  const n = received.filter((x) => x.checked).length;
  const btn = $("addReceivedBtn");
  btn.textContent = !n ? "Kayıt seç" : replacing() && items.length ? `Panoyu değiştir · ${n} kayıt` : `${n} kaydı panoma ekle`;
  btn.disabled = !n;
}

$("addReceivedBtn").addEventListener("click", async () => {
  const toAdd = received.filter((x) => x.checked);
  if (!toAdd.length) return;
  const previous = items;
  const replace = replacing() && previous.length > 0;
  const base = Date.now();
  const fresh = toAdd.map((x, i) => ({ ...newItem(x.title, x.text, x.color), pinned: !!x.pinned, createdAt: base - i }));
  items = replace ? fresh : [...previous, ...fresh];
  await persist();
  hideSheet();
  searchInput.value = "";
  activeId = null;
  firstRender = true;
  render();
  scrollEl.scrollTo({ top: 0 });
  if (replace) {
    toast(`Pano değiştirildi · ${fresh.length} kayıt`, {
      action: {
        label: "Geri al",
        run: async () => {
          items = previous;
          await persist();
          firstRender = true;
          render();
        }
      }
    });
  } else {
    toast(`${fresh.length} kayıt eklendi`);
  }
});

/* ---------- Pano kodu ---------- */

$("copyBoardBtn").addEventListener("click", async () => {
  closeMenu();
  if (!items.length) return toast("Panoda kayıt yok");
  const code = await KPCodec.encode(visibleOrder(), "", { board: true });
  if (await writeClipboard(code)) toast(`Pano kodu kopyalandı · ${items.length} kayıt`);
});

$("loadBoardBtn").addEventListener("click", async () => {
  closeMenu();
  openReceive();
  // Panoda hazır bir kod varsa doğrudan önizle
  try {
    const clip = await navigator.clipboard.readText();
    if (KPCodec.extractCode(clip)) {
      $("receiveInput").value = clip;
      preview();
    }
  } catch {}
});

/* ---------- Menü, tema, yedek ---------- */

function closeMenu() {
  $("menu").classList.remove("open");
  $("menu").inert = true;
  $("menuBtn").classList.remove("active");
}

$("menuBtn").addEventListener("click", (e) => {
  e.stopPropagation();
  const open = !$("menu").classList.contains("open");
  closeMenu();
  if (open) {
    $("menu").classList.add("open");
    $("menu").inert = false;
    $("menuBtn").classList.add("active");
  }
});
document.addEventListener("click", (e) => {
  if (!$("menu").contains(e.target)) closeMenu();
});

function syncTheme() {
  for (const b of $("themeSeg").children) b.classList.toggle("on", b.dataset.themeValue === KPTheme.get());
}
for (const b of $("themeSeg").children) {
  b.addEventListener("click", () => { KPTheme.set(b.dataset.themeValue); syncTheme(); });
}

$("exportBtn").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(items, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "kopyala-pano-yedek.json";
  a.click();
  URL.revokeObjectURL(a.href);
  closeMenu();
});

$("importBtn").addEventListener("click", () => $("importFile").click());
$("importFile").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (!Array.isArray(data)) throw new Error();
    const known = new Set(items.map((x) => x.id));
    let n = 0;
    for (const d of data) {
      if (typeof d?.text !== "string") continue;
      const id = typeof d.id === "string" && !known.has(d.id) ? d.id : crypto.randomUUID();
      items.push({
        id,
        title: String(d.title || ""),
        text: d.text,
        color: COLORS.includes(d.color) ? d.color : "",
        pinned: !!d.pinned,
        createdAt: Number(d.createdAt) || Date.now()
      });
      known.add(id);
      n++;
    }
    await persist();
    render();
    toast(`${n} kayıt yüklendi`);
  } catch {
    toast("Geçersiz yedek dosyası", { error: true });
  }
  e.target.value = "";
  closeMenu();
});

/* ---------- Arama ve klavye ---------- */

searchInput.addEventListener("input", () => {
  activeId = null;
  render();
  scrollEl.scrollTo({ top: 0 });
});
$("clearSearch").addEventListener("click", () => {
  searchInput.value = "";
  render();
  searchInput.focus();
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if ($("menu").classList.contains("open")) { e.preventDefault(); return closeMenu(); }
    if (openSheet) { e.preventDefault(); return hideSheet(); }
    if (selecting) { e.preventDefault(); return setSelecting(false); }
    if (searchInput.value) { e.preventDefault(); searchInput.value = ""; return render(); }
    return;
  }
  if (openSheet) return;

  const inSearch = document.activeElement === searchInput;
  if (e.key === "/" && !inSearch) {
    e.preventDefault();
    return searchInput.focus();
  }
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault();
    return moveActive(e.key === "ArrowDown" ? 1 : -1);
  }
  if (e.key === "Enter" && (inSearch || document.activeElement === document.body)) {
    e.preventDefault();
    if (!activeId) {
      if (query() && !visible.length) openCompose(null, query());
      return;
    }
    return selecting ? toggleSelect(activeId) : copyItem(activeId);
  }
});

// Sağ tık ya da paylaşım sayfasından eklenenler popup açıkken de görünsün
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.items) {
    items = changes.items.newValue || [];
    render();
  }
});

/* ---------- Başlat ---------- */

(async function init() {
  buildColorPicker();
  syncTheme();
  const data = await chrome.storage.local.get("items");
  items = data.items || [];
  render();
  searchInput.focus();
})();
