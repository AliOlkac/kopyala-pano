// Sağ tık menüsü: seçili metni panoya kaydet
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "pano-kaydet",
    title: "Kopyala Pano'ya kaydet",
    contexts: ["selection"]
  });
});

chrome.contextMenus.onClicked.addListener(async (info) => {
  if (info.menuItemId !== "pano-kaydet" || !info.selectionText) return;
  const text = info.selectionText.trim();
  if (!text) return;
  const { items = [] } = await chrome.storage.local.get("items");
  items.unshift({
    id: crypto.randomUUID(),
    title: "",
    text,
    pinned: false,
    createdAt: Date.now()
  });
  await chrome.storage.local.set({ items });
  chrome.action.setBadgeText({ text: "✓" });
  chrome.action.setBadgeBackgroundColor({ color: "#16a34a" });
  setTimeout(() => chrome.action.setBadgeText({ text: "" }), 1500);
});
