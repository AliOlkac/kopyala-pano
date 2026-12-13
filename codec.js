// Paylaşım kodu: "KP1." + base64url(deflate-raw(JSON))  — seçilen kayıtlar
// Pano kodu:     "KPB1." + aynı format                   — panonun tamamı (sabitlemeler dahil)
// JSON: { n: "Paylaşım adı", i: [["başlık", "metin", "renk"?, sabit?], ...] }
// Hem eklenti (popup + content script) hem de paylaşım sayfası bu dosyayı kullanır.
(function (root) {
  const PREFIX = "KP1.";
  const BOARD_PREFIX = "KPB1.";
  const SHARE_URL = "https://aliolkac.github.io/kopyala-pano/share/";
  const COLORS = ["violet", "blue", "teal", "green", "amber", "rose"];

  function toB64Url(bytes) {
    let bin = "";
    for (let i = 0; i < bytes.length; i += 0x8000) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    }
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function fromB64Url(str) {
    const b64 = str.replace(/-/g, "+").replace(/_/g, "/");
    const bin = atob(b64 + "===".slice((b64.length + 3) % 4));
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  async function pipe(bytes, stream) {
    const res = new Response(new Blob([bytes]).stream().pipeThrough(stream));
    return new Uint8Array(await res.arrayBuffer());
  }

  function row(it, board) {
    const color = COLORS.includes(it.color) ? it.color : "";
    if (board && it.pinned) return [it.title || "", it.text, color, 1];
    return color ? [it.title || "", it.text, color] : [it.title || "", it.text];
  }

  // board: true → panonun tamamını taşıyan "pano kodu" üretir
  async function encode(items, name = "", { board = false } = {}) {
    const payload = { n: name, i: items.map((it) => row(it, board)) };
    const json = new TextEncoder().encode(JSON.stringify(payload));
    const packed = await pipe(json, new CompressionStream("deflate-raw"));
    return (board ? BOARD_PREFIX : PREFIX) + toB64Url(packed);
  }

  // Kod, link ya da link içeren metin kabul eder
  function extractCode(input) {
    const m = String(input || "").match(/KPB?1\.[A-Za-z0-9_-]+/);
    return m ? m[0] : null;
  }

  async function decode(input) {
    const code = extractCode(input);
    if (!code) throw new Error("Geçerli bir paylaşım kodu bulunamadı");
    const board = code.startsWith(BOARD_PREFIX);
    const body = code.slice((board ? BOARD_PREFIX : PREFIX).length);
    const bytes = await pipe(fromB64Url(body), new DecompressionStream("deflate-raw"));
    const data = JSON.parse(new TextDecoder().decode(bytes));
    if (!data || !Array.isArray(data.i)) throw new Error("Bozuk paylaşım kodu");
    const items = data.i
      .filter((x) => Array.isArray(x) && typeof x[1] === "string")
      .map(([title, text, color, pinned]) => ({ title: String(title || ""), text, color: COLORS.includes(color) ? color : "", pinned: board && !!pinned }));
    return { name: String(data.n || ""), items, board };
  }

  function linkFor(code) {
    return SHARE_URL + "#" + code;
  }

  root.KPCodec = { encode, decode, extractCode, linkFor, SHARE_URL, COLORS };
})(typeof self !== "undefined" ? self : window);
