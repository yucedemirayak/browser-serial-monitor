# Browser Serial Monitor

Tarayıcıda çalışan basit bir seri port monitörü. [Web Serial API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Serial_API) üzerine kurulu, TypeScript + Vite ile yazıldı.

## Özellikler

- Port seçimi ve açma/kapama (Bağlan / Kes)
- Baud rate, data/stop bits, parity, flow control ayarları
- Gelen veriyi satır bazında terminalde gösterir
- Opsiyonel timestamp, autoscroll
- Komut gönderme (EOL seçimi: none / LF / CR / CRLF)
- Terminali temizleme, log'u `.txt` olarak indirme
- Cihaz çıkarıldığında otomatik bağlantı kapatma

## Gereksinimler

- **Chromium tabanlı tarayıcı**: Chrome, Edge, Opera, Brave. Firefox ve Safari Web Serial'ı desteklemiyor.
- **Güvenli context**: `localhost` veya HTTPS. `file://` ile açmak çalışmaz.
- **Linux**: Kullanıcının `dialout` grubunda olması gerekebilir (`sudo usermod -aG dialout $USER`, sonra oturum yenile).

## Kurulum

```bash
npm install
```

## Kullanım

### Geliştirme

```bash
npm run dev
```

[http://localhost:5173](http://localhost:5173) adresini Chromium tabanlı bir tarayıcıda aç.

### Production build

```bash
npm run build
npm run preview
```

Build çıktısı `dist/` klasörüne yazılır.

## Proje yapısı

```
.
├── index.html          # Giriş HTML'i
├── src/
│   ├── main.ts         # DOM bağlamaları
│   ├── serial.ts       # SerialMonitor sınıfı (Web Serial mantığı)
│   └── styles.css
├── package.json
└── tsconfig.json
```

## Sınırlamalar

- Tarayıcı sekmesi kapanırsa bağlantı da kapanır. Arka planda çalışmaz.
- Web Serial yalnızca Chromium tabanlı tarayıcılarda mevcuttur.
- Kullanıcı her bağlanışta port seçim diyalogunu onaylamalı (güvenlik gereği).
