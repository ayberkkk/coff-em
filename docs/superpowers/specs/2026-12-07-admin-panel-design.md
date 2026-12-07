# Süper admin: üye listesi

## Amaç
Sistemdeki üyeleri (kayıt olanları) görebilmek için salt-okunur bir yönetim ekranı.

## Hedefler / hedef dışı
- Hedef: toplam/hesaplı/yeni/aktif kullanıcı sayıları ve sayfalı üye listesi.
- Hedef dışı: silme, düzenleme, rol yönetimi.
- Anti-hedef: kullanıcıların günlük içeriği, notları, fotoğrafları gösterilmez (gizlilik sayfası doğru kalmalı).

## Yaklaşımlar
1. **`ADMIN_EMAILS` ortam değişkeni (seçilen):** şema değişmez, admin `.env`'den belirlenir.
2. `users.is_admin` sütunu: migration + ilk admin'i elle psql ile yazmak gerekir.
3. Arayüzsüz SQL sorgusu: "görelim" isteğini karşılamaz.

## Tasarım
- Sunucu: `ADMIN_EMAILS` (virgülle ayrılmış, küçük harf). `adminOnly` ara katmanı: admin değilse 404.
- `GET /api/admin/users?offset=&limit=` → `{ stats: { total, withAccount, newLast7d, activeLast7d }, users: [{ id, email, displayName, createdAt, lastSeenAt, entryCount, deviceCount }], total }`. Sıralama: `created_at desc`.
- `/auth/me` cevabına `isAdmin` eklenir.
- İstemci: `/app/yonetim` ekranı; "Ben" sayfasında yalnızca admin'e bağlantı.
- Testler: admin olmayan 404 alır, admin listeyi görür.
