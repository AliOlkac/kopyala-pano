# 📋 Kopyala Pano

Sık kullandığın metinleri (e-posta, adres, IBAN, şablon mesajlar, kod parçaları…) kaydet, **tek tıkla kopyala** ve **link ile başkalarıyla paylaş**.

Chrome / Edge / Brave ve diğer Chromium tabanlı tarayıcılarda çalışan bir tarayıcı eklentisi (Manifest V3).

## Özellikler

- **Tek tıkla kopyala** – kayda tıkla, panoya kopyalanır.
- **Kaydet** – başlık (isteğe bağlı) + metin. `Ctrl/Cmd + Enter` ile hızlı kaydet.
- **Panodan yapıştır** – panodaki metni tek tuşla forma al.
- **Sağ tık ile kaydet** – herhangi bir sayfada metni seç → sağ tık → “Kopyala Pano'ya kaydet”.
- **Sabitle (★)** – önemli kayıtlar her zaman en üstte.
- **Düzenle / Sil**
- **Arama** – başlık ve içerikte anında filtreleme.
- **Paylaş (🔗)** – istediğin kayıtları seç, bir link oluştur. Linki açan herkes kayıtları görür ve tek tıkla kopyalar; eklentisi olmayanlar bile.
- **İçe al (📥)** – birinin paylaştığı linki ya da kodu yapıştır, istediğin kayıtları kendi panona ekle. Paylaşım sayfasında eklenti kuruluysa **“Panoma ekle”** butonu da çıkar.
- **Yedekle** – JSON olarak dışa / içe aktar.
- **Kısayol** – `Alt + Shift + V` ile panoyu aç.
- Açık / koyu tema otomatik.

Tüm veriler yalnızca senin tarayıcında (`chrome.storage.local`) tutulur.

## Paylaşım nasıl çalışır?

Seçtiğin kayıtlar sıkıştırılıp linkin `#` sonrasına yazılır:

```
https://aliolkac.github.io/kopyala-pano/share/#KP1.xxxxxxxx
```

- Sunucu, veritabanı ya da hesap yok. Kayıtlar **linkin kendisinde** taşınır. `#` sonrası tarayıcıdan dışarı gönderilmez.
- Linke sahip olan herkes içeriği görebilir. Şifre gibi gizli bilgileri paylaşma.
- `KP1.` ile başlayan kısım **paylaşım kodu**dur. WhatsApp, e-posta gibi yerlere tek başına da yapıştırılabilir.
- Çok sayıda/uzun kayıt linki uzatır. Çok büyük paylaşımlar için JSON yedeği kullan.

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
| `codec.js` | Paylaşım kodu oluşturma / çözme (KP1 formatı) |
| `content.js` | Paylaşım sayfasına “Panoma ekle” butonunu ekler |
| `share/index.html` | Paylaşım linklerinin açıldığı sayfa (GitHub Pages) |
| `icons/` | Eklenti ikonları |
