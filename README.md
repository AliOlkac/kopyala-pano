# 📋 Kopyala Pano

Sık kullandığın metinleri (e-posta, adres, IBAN, şablon mesajlar, kod parçaları…) kaydet, **tek tıkla kopyala** ve **link ile başkalarıyla paylaş**.

Chrome / Edge / Brave ve diğer Chromium tabanlı tarayıcılarda çalışan bir tarayıcı eklentisi (Manifest V3).

## Özellikler

- **Tek tıkla kopyala** – karta tıkla, panoya kopyalanır.
- **Klavye ile ışık hızında** – popup açılınca yazmaya başla, `↑` `↓` ile gez, `Enter` ile kopyala, `Esc` ile temizle.
- **Arama** – başlık ve içerikte anında filtreleme, eşleşen kısım vurgulanır.
- **Renk etiketleri** – kayıtlara renk ver, bir bakışta bul.
- **Sabitle (★)** – önemli kayıtlar her zaman en üstte.
- **Sağ tık ile kaydet** – herhangi bir sayfada metni seç → sağ tık → “Kopyala Pano'ya kaydet”.
- **Paylaş** – istediğin kayıtları seç; link ve **QR kod** oluşsun. Linki açan herkes kayıtları görür ve tek tıkla kopyalar; eklentisi olmayanlar bile.
- **İçe al** – birinin paylaştığı linki ya da kodu yapıştır, istediğin kayıtları kendi panona ekle. Paylaşım sayfasında eklenti kuruluysa **“Panoma ekle”** butonu da çıkar.
- **Pano kodu** – ⋯ menüsünden panonun tamamını tek bir kod olarak kopyala, başka bir tarayıcıda ya da bilgisayarda yapıştır. Eski kayıtlar silinsin mi kalsın mı diye sorar (varsayılan: silinsin), yanlışlıkla olursa “Geri al” var.
- **Silmeyi geri al**, düzenleme, JSON yedeği.
- **Açık / koyu / otomatik tema.**
- **Kısayol** – `Alt + Shift + V` ile panoyu aç.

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
| `theme.js` | Açık / koyu tema seçimi |
| `fonts/` | Geist yazı tipi (SIL OFL) |
| `vendor/qrcode.js` | QR kod üretici (qrcode-generator, MIT) |
| `background.js` | Sağ tık menüsü |
| `codec.js` | Paylaşım kodu oluşturma / çözme (KP1 formatı) |
| `content.js` | Paylaşım sayfasına “Panoma ekle” butonunu ekler |
| `share/index.html` | Paylaşım linklerinin açıldığı sayfa (GitHub Pages) |
| `icons/` | Eklenti ikonları |
