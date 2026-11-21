# 📋 Kopyala Pano

Sık kullandığın metinleri (e-posta, adres, IBAN, şablon mesajlar, kod parçaları…) kaydet, **tek tıkla kopyala**.

Chrome / Edge / Brave ve diğer Chromium tabanlı tarayıcılarda çalışan bir tarayıcı eklentisi (Manifest V3).

## Özellikler

- **Tek tıkla kopyala** – kayda tıkla, panoya kopyalanır.
- **Kaydet** – başlık (isteğe bağlı) + metin. `Ctrl/Cmd + Enter` ile hızlı kaydet.
- **Panodan yapıştır** – panodaki metni tek tuşla forma al.
- **Sağ tık ile kaydet** – herhangi bir sayfada metni seç → sağ tık → “Kopyala Pano'ya kaydet”.
- **Sabitle (★)** – önemli kayıtlar her zaman en üstte.
- **Düzenle / Sil**
- **Arama** – başlık ve içerikte anında filtreleme.
- **Yedekle** – JSON olarak dışa / içe aktar.
- **Kısayol** – `Alt + Shift + V` ile panoyu aç.
- Açık / koyu tema otomatik.

Tüm veriler yalnızca senin tarayıcında (`chrome.storage.local`) tutulur, hiçbir yere gönderilmez.

## Kurulum

1. Bu repoyu indir: **Code → Download ZIP** ve ZIP'i bir klasöre çıkar (ya da `git clone`).
2. Chrome'da `chrome://extensions` adresine git.
3. Sağ üstten **Geliştirici modu**nu aç.
4. **Paketlenmemiş öğe yükle** butonuna bas ve çıkardığın klasörü seç.
5. Araç çubuğundaki yapboz simgesinden **Kopyala Pano**'yu sabitle.

## Dosyalar

| Dosya | Görev |
|---|---|
| `manifest.json` | Eklenti tanımı ve izinler |
| `popup.html` / `popup.css` / `popup.js` | Pano arayüzü |
| `background.js` | Sağ tık menüsü |
| `icons/` | Eklenti ikonları |
