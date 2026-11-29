// Paylaşım formatı: "KP1." + base64url(deflate-raw(JSON))
// JSON: { n: "Paylaşım adı", i: [["başlık", "metin", "renk"?], ...] }
// Hem eklenti (popup + content script) hem de paylaşım sayfası bu dosyayı kullanır.
(function (root) {
  const PREFIX = "KP1.";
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

  async function encode(items, name = "") {
    const payload = { n: name, i: items.map((it) => (COLORS.includes(it.color) ? [it.title || "", it.text, it.color] : [it.title || "", it.text])) };
    const json = new TextEncoder().encode(JSON.stringify(payload));
    const packed = await pipe(json, new CompressionStream("deflate-raw"));
    return PREFIX + toB64Url(packed);
  }

  // Kod, link ya da link içeren metin kabul eder
  function extractCode(input) {
    const m = String(input || "").match(/KP1\.[A-Za-z0-9_-]+/);
    return m ? m[0] : null;
  }

  async function decode(input) {
    const code = extractCode(input);
    if (!code) throw new Error("Geçerli bir paylaşım kodu bulunamadı");
    const bytes = await pipe(fromB64Url(code.slice(PREFIX.length)), new DecompressionStream("deflate-raw"));
    const data = JSON.parse(new TextDecoder().decode(bytes));
    if (!data || !Array.isArray(data.i)) throw new Error("Bozuk paylaşım kodu");
    const items = data.i
      .filter((x) => Array.isArray(x) && typeof x[1] === "string")
      .map(([title, text, color]) => ({ title: String(title || ""), text, color: COLORS.includes(color) ? color : "" }));
    return { name: String(data.n || ""), items };
  }

  function linkFor(code) {
    return SHARE_URL + "#" + code;
  }

  root.KPCodec = { encode, decode, extractCode, linkFor, SHARE_URL, COLORS };
})(typeof self !== "undefined" ? self : window);
