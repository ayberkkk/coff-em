# Coff'em — cebindeki kişisel kahveci

"Bugün ne içsem?" sorusuna cevap veren, kahveyi evde nasıl yapacağını gösteren ve içtiklerini puanlayıp kaydettiğin kişisel kahve günlüğü. *by wutify*

- **Landing:** `/` (statik HTML/CSS, `index.html` + `landing/`)
- **Uygulama:** `/app` (React PWA, `app/index.html` + `src/`) — telefona kurulabilir, offline çalışır
- **API:** `/api` (Node + Hono, `server/`) → **PostgreSQL**

## Mimari

```
Telefon (PWA)                         Sunucu (docker compose)
┌──────────────────────┐   /api   ┌───────┐   ┌──────┐   ┌──────────┐
│ React + Dexie        │ ───────▶ │ nginx │──▶│ api  │──▶│ postgres │
│ (yerel kopya, offline)│ ◀─────── │  web  │   │ Hono │   │    17    │
└──────────────────────┘  senkron  └───────┘   └──────┘   └──────────┘
```

- **Offline-first:** Kayıtlar önce cihazdaki IndexedDB'ye (Dexie) yazılır, arka planda `/api/sync` ile Postgres'e senkronlanır (açılışta, internet gelince, sekme öne gelince, yazmadan 2 sn sonra, 5 dk'da bir). Çakışmada son yazan kazanır (`updatedAt`), silme yumuşaktır.
- **Giriş yok:** Cihaz ilk açılışta anonim bir anahtar alır (sunucuda yalnızca SHA-256 özeti tutulur). Telefon değişirse **Ben → Cihazlar** altından 10 dk geçerli eşleştirme kodu (`COFF-XXXX-XXXX`) alıp yeni cihazda girersin; iki cihazın kayıtları birleşir.
- **Öneri motoru** kural tabanlı, saf TypeScript (`src/engine/`) — ruh hali, süt, süre, ekipman, günün saati ve geçmiş puanlarından çıkan zevk profiline göre puanlar.
- **İçerik** (tarifler, içecekler, sözlük, bölgeler) `src/content/` altında veri dosyalarında.
- İstemci–API sözleşmesi: `shared/sync.ts`.

## Renk paleti — "Gece Kahvehanesi" (varsayılan, koyu) + "Clean Roast" (açık)

Varsayılan koyu fanzin teması; Ben → Görünüm'den Açık / Sistem seçilebilir (yalnızca cihazda, `localStorage` `coffem.theme`; `app/index.html` içindeki satır içi betik ilk boyamadan önce `<html data-theme>` koyar). Tokenlar `src/styles/global.css` (`@theme` = koyu, `[data-theme='light']` = açık); landing'de `landing/landing.css` (`:root`). Çizimler (`src/art`) temadan bağımsız `--art-*` değişkenlerini kullanır ve koyu zeminde krem "tabak" (`.art-plate`) üstünde durur.

| Rol | Koyu | Açık | Not |
|---|---|---|---|
| Zemin | `#15100D` + noktalı raster | `#FAF7F2` | |
| Kart / kap | `#211812` / `#2B1F18` | `#FFFFFF` / `#EFE8DF` | |
| Metin | `#F7EEDF` | `#1E1611` | 16.4:1 / 16.7:1 |
| İkincil metin | `#C9B8A6` | `#6B5F56` | 9.0:1 kartta / 6.2:1 |
| Ana eylem | crema `#F2B45A` + mürekkep `#1E1410` | espresso `#2A1C14` + beyaz | 9.9:1 / 16.5:1 |
| Vurgu | kiremit `#E2683C` | `#B8461F` | 5.2:1 kartta / 5.0:1 |
| Sakin gösterge | adaçayı `#7FC8A0` | `#2F6B4B` | 8.9:1 kartta |
| Favori | böğürtlen `#F28AA0` (mürekkep metin) | aynı | 7.7:1 |
| Etkileşimli kenar | `#9A8676` | `#8C7F75` | ≥3:1 |

Fanzin parçaları (`global.css` → `@layer components`): `.kicker`, `.zine-title` (+ `<em>` vurgu), `.sticker`/`.slab` (kalın kenar + sert gölge), `.press` (basınca çöken), `.art-plate`, `.frame` (fotoğraf/çizim çerçevesi), `.wobble`, `.tape`, `.spec-block` (krema tarif bileti). Yatay kart rafı: `src/components/Shelf.tsx` + `.shelf*` (scroll-snap, oklar, tekerlek, sürükle, solma maskesi, ←/→) — Rehber ekipman filtresi, Tarifi değiştir, Hızlı demle. "Ne içsek?" afiş renkleri sabit: `src/features/suggest/quiz.css`.

## Klasörler

| Yol | İçerik |
|---|---|
| `src/features/` | Ekranlar: `home`, `suggest` (Ne içsek?), `guide` (Rehber + demleme modu), `journal` (Günlük, puanlama, paylaşım kartı), `me` (profil, istatistik, kafein, ekipmanlarım, rozetler, senkron), `beans` (Kahvelerim: kendi çekirdeklerin, bölge varsayılanları) |
| `src/engine/` | Öneri motoru, zevk profili, kafein, istatistik (+ testler) |
| `src/db/` | Dexie şeması, kayıt fonksiyonları, senkron motoru (+ testler) |
| `src/content/` | Tarif/içecek/sözlük/bölge verileri |
| `src/components/` | Tasarım sistemi bileşenleri, ikonlar (Material Symbols, yalnızca kullanılanlar) |
| `server/` | API, SQL migration'lar, entegrasyon testleri |
| `deploy/nginx.conf` | nginx config (landing, `/app` SPA fallback, `/api` proxy, cache başlıkları) |
| `stitch_coff_em_personal_coffee_companion/` | Stitch tasarım çıktıları ve tasarım sistemi |

## Geliştirme

Gerekenler: Node 22+, Docker.

```bash
npm install
cp .env.example .env          # POSTGRES_PASSWORD'ü değiştir
docker compose up -d db api   # Postgres + API (migration'lar açılışta otomatik)
npm run dev                   # http://localhost:5173/app/  (/api → 127.0.0.1:8787 proxy)
```

Testler:

```bash
npm test                      # istemci: motor, Dexie, senkron, ekran mantığı
cd server && npm install && npm test   # API entegrasyon testleri (compose'daki Postgres'e karşı)
npm run typecheck
```

Tüm yığını üretimdeki gibi yerelde çalıştırmak:

```bash
npm run build                 # → dist/
docker compose up -d --build  # http://localhost:8080  (landing /, uygulama /app, API /api)
```

### E-posta (şifre sıfırlama)

"Şifremi unuttum" 30 dk geçerli, tek kullanımlık bir bağlantı e-postalar (`/app/sifre-yenile#token=…`; jeton URL parçasında, sunucuda yalnızca SHA-256 özeti tutulur). Yeni şifre belirlenince hesabın **tüm cihazları çıkış yapar**, bağlantıyı açan cihaz giriş yapmış olur.

- Yerelde `docker compose up -d` **Mailpit**'i de açar: API'nin gönderdiği her e-posta **http://localhost:8025**'te görünür, dışarı hiçbir şey gitmez.
- `SMTP_URL` hiç yoksa (örn. API'yi compose dışında `cd server && npm run dev` ile çalıştırırken) e-posta gönderilmez; geliştirmede bağlantıyla birlikte API konsoluna yazılır, üretimde yalnızca uyarı loglanır.
- Ortam değişkenleri (`api` servisi): `SMTP_URL` (varsayılan `smtp://mailpit:1025`), `MAIL_FROM` (`Coff'em <no-reply@coffem.local>`), `APP_URL` (bağlantıların kökü, varsayılan `http://localhost:8080`).

## Sunucuya kurulum (hızlı yol: docker-compose.prod.yml)

Boş bir sunucuda (Docker kurulu, 80/443 açık, DNS A kaydı sunucuyu gösteriyor):

```sh
git clone https://github.com/ayberkkk/coff-em.git && cd coff-em
# .env: POSTGRES_PASSWORD (uzun, rastgele), DOMAIN, APP_URL=https://<alan-adı>, istersen SMTP_URL
docker compose -f docker-compose.prod.yml up -d --build
```

Caddy HTTPS sertifikasını kendisi alır; site derlemesi sunucuda Docker içinde yapılır (Node gerekmez).
Güncelleme: `git pull && docker compose -f docker-compose.prod.yml up -d --build`.

## Sunucuya kurulum (elle)

1. Repoyu sunucuya al, `.env` oluştur (güçlü bir `POSTGRES_PASSWORD`).
2. `npm ci && npm run build` (ya da `dist/`'i CI'da üretip kopyala).
3. `docker-compose.yml` içinde üretim için:
   - `db` servisindeki `ports` bloğunu **sil** (Postgres dışarı açılmasın).
   - `api` servisindeki `ports` bloğunu **sil** — API'ye yalnızca nginx üzerinden erişilmeli (rate limit `X-Real-IP`'ye güveniyor).
4. E-posta: `.env`'de gerçek bir SMTP ver — `SMTP_URL=smtps://kullanici:sifre@smtp.saglayici.com:465` (ya da `smtp://…:587`), `MAIL_FROM` (SPF/DKIM'i ayarlı bir alan adından, örn. `Coff'em <no-reply@coffem.wutify.com>`), `APP_URL=https://alan-adin`. `docker-compose.yml`'den `mailpit` servisini **sil**.
5. `docker compose up -d --build`.
6. TLS: `deploy/nginx.conf` içindeki `DEĞİŞTİR` işaretli satırları (server_name, root) düzenle ve yorumdaki 443/HTTP→HTTPS bloğunu aç; ya da önünde ayrı bir reverse proxy (Caddy/Traefik/host nginx) varsa `web` servisini ona bağla. PWA kurulumu ve Service Worker için **HTTPS şart**.
7. Domain: `index.html`, `public/robots.txt`, `public/sitemap.xml` içindeki `TODO(domain)` (`https://coffem.wutify.com/`) yer tutucusunu gerçek alan adıyla değiştir.

nginx kendi sunucunda docker dışında çalışacaksa `deploy/nginx.conf`'u doğrudan kullanabilirsin: `root`'u `dist/` yoluna, `/api` upstream'ini API adresine çevir.

Yedek: `docker compose exec db pg_dump -U coffem coffem > yedek.sql`. Kullanıcı verisi hesaba otomatik senkronlanır; cihaz değişiminde Ben → Cihazlar altındaki eşleştirme kodu kullanılır.

## İleride

- Play Store: TWA ile paketlenebilir (`/.well-known/assetlinks.json` eklemek yeterli, manifest `id`/`scope` hazır).
- Bundle küçültme: ekranlar route bazında `lazy` yüklenebilir (şu an ~190 KB gzip).
