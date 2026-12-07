# Süper Admin Üye Listesi Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `ADMIN_EMAILS` ile belirlenen hesapların sistemdeki üyeleri salt-okunur görebildiği `/app/yonetim` ekranı.

**Architecture:** Sunucu `ADMIN_EMAILS`'i `createApp` seçeneği olarak alır; `adminOnly` ara katmanı admin değilse 404 döner. `GET /api/admin/users` istatistik + sayfalı liste verir, `/auth/me` `isAdmin` ekler. İstemci `src/db/admin.ts` ile çağırır, `src/features/admin/` ekranı gösterir.

**Tech Stack:** Hono, postgres.js, zod, vitest (server); React + react-router + Dexie (client).

**Spec:** `docs/superpowers/specs/2026-12-07-admin-panel-design.md`

## Global Constraints

- Admin değilse (anonim, hesaplı ama listede değil, anahtarsız) admin uçları **404 `{ error: 'not_found' }`** döner — 401/403 değil.
- Günlük içeriği (name, note, photo, taste vb.) yanıtta **asla** yer almaz; yalnızca sayılar.
- `ADMIN_EMAILS` virgülle ayrılır, boşluk kırpılır, küçük harfe çevrilir; boş/yoksa hiç admin yok.
- Gerçek admin e-postası repoya yazılmaz; `.env.example`'da boş değer.
- Arayüz metinleri Türkçe.

## Review Focus

- E-posta büyük harfle yazılmış `ADMIN_EMAILS` (`Ben@X.com`) → yine admin sayılmalı. (Task 1 testi)
- Silinmiş günlük kayıtları (`deleted_at` dolu) `entryCount`'a sayılmamalı. (Task 1 testi)
- Hiç cihaz anahtarı kalmamış kullanıcı (çıkış yapmış) → `lastSeenAt: null`, `deviceCount: 0`, liste bozulmamalı. (Task 1 testi)
- `limit`/`offset` saçma değerler (`limit=99999`, `offset=-1`, `abc`) → 400 değil, sınırlara kırpılır (limit 1–100, varsayılan 50; offset ≥ 0). (Task 1 testi)
- Admin olmayan istemci `isAdmin` görmezse bağlantı görünmez; eski önbellekteki `AccountInfo`'da `isAdmin` yoksa `false` sayılır. (Task 2)

---

### Task 1: Sunucu — admin yetkisi, `/admin/users`, `/auth/me` isAdmin

**Files:**
- Modify: `shared/sync.ts` (AccountInfo + admin tipleri)
- Modify: `server/src/app.ts` (seçenek, ara katman, uç, /auth/me)
- Modify: `server/src/index.ts` (env'den oku)
- Modify: `docker-compose.yml`, `docker-compose.prod.yml` (api env: `ADMIN_EMAILS: ${ADMIN_EMAILS:-}`), `.env.example`
- Modify: `src/db/fakeServer.ts` (`/auth/me` yanıtına `isAdmin: false`)
- Test: `server/test/admin.test.ts`

**Interfaces:**
- Produces (`shared/sync.ts`):
  - `AccountInfo` + `isAdmin?: boolean` (yalnızca `/auth/me` doldurur; signup/login yanıtı eklemez)
  - `interface AdminUser { id: string; email: string | null; displayName: string | null; createdAt: string /* ISO */; lastSeenAt: string | null; entryCount: number; deviceCount: number }`
  - `interface AdminStats { total: number; withAccount: number; newLast7d: number; activeLast7d: number }`
  - `interface AdminUsersResponse { stats: AdminStats; users: AdminUser[]; total: number }`
  - Yorum: `// GET /api/admin/users?offset=&limit=  (auth, admin) → AdminUsersResponse; admin değilse 404`
- Produces (`app.ts`): `AppOptions.adminEmails?: string[]`; `export function parseAdminEmails(raw: string | undefined): string[]`

- [ ] **Step 1: Failing tests** — `server/test/admin.test.ts`, `makeApp(sql, { adminEmails: parseAdminEmails(' Admin+X@Example.com , ') })` ile. Admin hesabı: register → `/auth/signup` `admin+x@example.com` (benzersiz olsun: `admin+${uuid8}@example.com` ve parse'a da o verilir, büyük harfle).
  - `non-admin gets 404`: anonim anahtar → 404 `{ error: 'not_found' }`; hesaplı ama admin olmayan → 404; anahtarsız → 404.
  - `admin sees users with counts, no journal content`: başka bir kullanıcı 2 kayıt senkronlar, birini `deletedAt` ile siler → listede o kullanıcı `entryCount: 1`, `deviceCount: 1`, `lastSeenAt` string; `JSON.stringify(body)` kayıt `note` metnini içermez; `stats.total >= 2`, `stats.withAccount >= 1`.
  - `user with no devices`: bir kullanıcının `device_keys` satırlarını SQL ile sil → admin listesinde `lastSeenAt: null`, `deviceCount: 0`.
  - `clamps paging`: `?limit=99999` → `users.length <= 100`; `?limit=abc&offset=-1` → 200; `?limit=1` → `users.length === 1`, sıralama `createdAt` azalan (limit=2 ile iki kaydın tarihleri azalan).
  - `/auth/me isAdmin`: admin → `isAdmin: true`; normal → `false`.
  - `parseAdminEmails`: `parseAdminEmails(undefined)` → `[]`, `' A@B.com ,,c@d.com'` → `['a@b.com','c@d.com']`.
- [ ] **Step 2:** `cd server && npx vitest run test/admin.test.ts` → FAIL.
- [ ] **Step 3: Implement.** `adminOnly` ara katmanı `auth` ile aynı anahtar doğrulamasını yapar ama hata durumunda 401 yerine 404 döner, sonra `accountOf(userId).email` listede değilse 404. Sorgu: `users` üzerinde `left join lateral` ile `count(*) filter (where deleted_at is null)` entries ve `count(*), max(last_seen_at)` device_keys; `order by created_at desc, id`. Stats tek sorgu (`count(*) filter (...)`), `activeLast7d` = son 7 günde `last_seen_at`'i olan bir device_key'i bulunan kullanıcı sayısı. Sayılar `int`'e cast (`::int`). `index.ts`: `adminEmails: parseAdminEmails(process.env.ADMIN_EMAILS)`. Compose dosyalarında api env'e ekle, `.env.example`'a `# Süper admin e-postaları (virgülle). Boş = admin yok.\nADMIN_EMAILS=`.
- [ ] **Step 4:** `cd server && npx vitest run` → hepsi PASS; `cd server && npx tsc --noEmit` temiz.
- [ ] **Step 5: Commit** `feat(api): süper admin üye listesi (ADMIN_EMAILS)`

### Task 2: İstemci — yönetim ekranı

**Files:**
- Create: `src/db/admin.ts`
- Create: `src/features/admin/AdminScreen.tsx`, `src/features/admin/routes.tsx`
- Modify: `src/routes.tsx` (rotayı ekle, URL sözleşmesi yorumuna `/yonetim` satırı)
- Modify: `src/hooks/useAccount.ts` (`isAdmin: boolean` döndür, `acc?.isAdmin === true`)
- Modify: `src/features/me/MeScreen.tsx` (hesap bölümünde admin'e `ButtonLink to="/yonetim"` "Yönetim")
- Modify: `src/db/fakeServer.ts` (`/admin/users` → 404)
- Test: `src/db/admin.test.ts`

**Interfaces:**
- Consumes: `AdminUsersResponse`, `AdminUser` (Task 1); `call`, `resolve`, `META_KEY` (`src/db/sync.ts`); `getMeta` (`src/db/db`).
- Produces: `fetchAdminUsers(opts: { offset?: number; limit?: number } & SyncDeps = {}): Promise<AdminUsersResponse>` — anahtar yoksa `SyncError('no key', 401, 'unauthorized')`.

- [ ] **Step 1: Failing test** — `src/db/admin.test.ts`: fake fetch (`SyncDeps.fetch`) çağrılan URL'yi yakalar; `fetchAdminUsers({ offset: 50, limit: 50, ... })` → URL `/admin/users?offset=50&limit=50` içerir, `Authorization: Bearer <key>` var, yanıt aynen döner. Anahtarsız → `SyncError` status 401. (Mevcut `src/db/*.test.ts` içindeki fake-deps kurulumunu örnek al.)
- [ ] **Step 2:** `npx vitest run src/db/admin.test.ts` → FAIL.
- [ ] **Step 3: Implement** `fetchAdminUsers` ve ekran. Ekran: başlık "Yönetim", 4 stat kutusu (Toplam kullanıcı / Hesap açan / Son 7 günde yeni / Son 7 günde aktif), altında `hairline-list` liste: satırda ad (displayName → e-posta → "Anonim cihaz"), e-posta, "Katıldı: <tarih>", "Son görülme: <tarih | —>", "<n> kayıt · <m> cihaz". Tarih `toLocaleDateString('tr')`. Altta "Daha fazla" butonu (`users.length < total` iken offset += 50, sonuçları ekler). 404 hatasında "Bu sayfaya erişimin yok." mesajı; çevrimdışıda hata metni. Rota `{ path: 'yonetim', element: <AdminScreen />, handle: { hideNav: true } }`. Mevcut `ui` bileşenleri ve `me.css`/`auth.css` sınıflarını kullan, yeni tasarım dili icat etme.
- [ ] **Step 4:** `npx vitest run` ve `npm run typecheck` → PASS/temiz.
- [ ] **Step 5: Commit** `feat(app): yönetim ekranı (/yonetim)`
