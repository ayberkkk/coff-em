// Coff'em istemci ↔ API senkron sözleşmesi. Hem src/ (PWA) hem server/ bu dosyayı kullanır.
// Model: offline-first. İstemci Dexie'ye yazar, değişen kayıtları push eder, sunucudaki
// yenileri `cursor`dan itibaren pull eder. Çakışmada son yazan kazanır (updatedAt).

import type { Bean, Entry } from '../src/content/types';

/** Senkronlanan kayıt: silme yumuşaktır (deletedAt). */
export type SyncEntry = Entry & {
  updatedAt: number;
  deletedAt?: number | null;
};

/** Kullanıcının kendi kahvesi (Kahvelerim); entries ile aynı kurallar: yumuşak silme + LWW. */
export type SyncBean = Bean & {
  updatedAt: number;
  deletedAt?: number | null;
};

export interface SyncSetting {
  key: string;
  value: unknown;
  updatedAt: number;
}

// POST /api/auth/register  (gövde yok)
export interface RegisterResponse {
  userId: string;
  /** Gizli cihaz anahtarı. İstemci saklar, her istekte `Authorization: Bearer <deviceKey>` */
  deviceKey: string;
}

// POST /api/pair/code  (auth) → bu kullanıcı için 10 dk geçerli eşleştirme kodu
export interface PairCodeResponse {
  /** Örn. "COFF-7K2M-9QXT" */
  code: string;
  expiresAt: number;
}

// POST /api/pair/claim  { code }  → kodu girilen kullanıcıya bağlı yeni cihaz anahtarı.
// Auth opsiyonel: istemci mevcut cihaz anahtarını Bearer olarak gönderirse ve bu anahtar
// hedeften farklı bir kullanıcıya aitse, sunucu o eski kullanıcının entries/settings/photos
// (+ beans) satırlarını hedef kullanıcıya taşır (settings/entry çakışmasında updatedAt büyük olan kalır,
// taşınan satırlara yeni rev verilir), eski cihaz anahtarını siler. Böylece iki cihazın
// kayıtları birleşir.
export interface PairClaimRequest {
  code: string;
}
export type PairClaimResponse = RegisterResponse;
// Bu cihaz bir hesaba (e-postalı kullanıcıya) bağlıysa claim 409 { error: 'account_device' } döner:
// hesabın silinmemesi için önce diğer cihazda o hesapla giriş yapılmalı.

// --- Hesaplar (isteğe bağlı) ---
// Anonim kullanıcı e-posta + şifre ekleyerek hesaba dönüşür (veri aynı kullanıcıda kalır).
// Hatalar: { error: string } — 400 invalid_body, 401 unauthorized | invalid_credentials,
// 409 email_taken | already_has_account | no_account | logout_first, 429 rate_limited.

/** Şifre kuralları (istemci ve sunucu aynı). */
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;
export const DISPLAY_NAME_MAX = 40;

export interface AccountInfo {
  userId: string;
  /** null = anonim kullanıcı */
  email: string | null;
  displayName: string | null;
  /** Yalnızca GET /auth/me doldurur: ADMIN_EMAILS listesindeki hesap. */
  isAdmin?: boolean;
}

// GET /api/admin/users?offset=&limit=  (auth, admin) → AdminUsersResponse; admin değilse 404 not_found.
// limit 1–100 (varsayılan 50), offset ≥ 0; en yeni kayıt önce. Günlük içeriği asla dönmez, yalnızca sayılar.
export interface AdminUser {
  id: string;
  /** null = anonim cihaz */
  email: string | null;
  displayName: string | null;
  /** ISO */
  createdAt: string;
  /** Cihazlarının en son görülmesi (ISO); hiç cihazı kalmadıysa null */
  lastSeenAt: string | null;
  /** Silinmemiş günlük kaydı sayısı */
  entryCount: number;
  deviceCount: number;
}
export interface AdminStats {
  total: number;
  withAccount: number;
  newLast7d: number;
  activeLast7d: number;
}
// GET /api/admin/users/:id  (auth, admin) → AdminUserDetail; admin değilse ya da üye yoksa 404.
// Silinmemiş kayıtlar ve çekirdekler, en yeniden eskiye. Fotoğraf: GET /api/admin/users/:id/photos/:photoId
export interface AdminDevice {
  createdAt: string;
  lastSeenAt: string;
}
export interface AdminUserDetail {
  user: AdminUser;
  devices: AdminDevice[];
  entries: SyncEntry[];
  beans: SyncBean[];
}
export interface AdminUsersResponse {
  stats: AdminStats;
  users: AdminUser[];
  /** Filtre/aramaya uyan üye sayısı */
  total: number;
}
/** GET /api/admin/users?q=&filter= : q e-posta/ad/kimlikte arar; filter all|account|anon|active */
export type AdminUserFilter = 'all' | 'account' | 'anon' | 'active';

// GET /api/admin/overview  (admin) → AdminOverview: büyüme, kullanım ve depolama özeti.
export interface AdminOverview {
  users: { total: number; withAccount: number; newLast7d: number; newLast30d: number; activeLast7d: number; activeLast30d: number };
  entries: { total: number; last7d: number; last30d: number; avgRating: number | null; atHome: number; atCafe: number; withPhoto: number };
  beans: number;
  storage: { photos: number; photoBytes: number; dbBytes: number };
  /** Son 30 gün, en eskiden en yeniye; gün = Europe/Istanbul takvim günü (YYYY-MM-DD) */
  daily: { day: string; signups: number; entries: number }[];
  topDrinks: { id: string; count: number }[];
  topRecipes: { id: string; count: number }[];
  topRegions: { id: string; count: number }[];
}

// POST /api/admin/users/:id/signout → 204 (hesabın tüm cihaz anahtarları iptal)
// DELETE /api/admin/users/:id → 204; admin hesabı silinemez (409 cannot_touch_admin)
// GET /api/admin/audit?limit= → AdminAuditEntry[] (en yeni önce)
export type AdminAction = 'view_user' | 'signout_user' | 'delete_user';
export interface AdminAuditEntry {
  id: number;
  adminEmail: string;
  action: AdminAction;
  targetId: string | null;
  targetEmail: string | null;
  createdAt: string;
}

// POST /api/auth/signup  (auth: mevcut cihaz anahtarı) { email, password, displayName? } → 201 AccountInfo
// Bu kullanıcıya e-posta + şifre ekler; cihaz anahtarı ve veriler aynen kalır.
export interface SignupRequest {
  email: string;
  password: string;
  displayName?: string | null;
}
export type SignupResponse = AccountInfo;

// POST /api/auth/login  { email, password }  (Bearer opsiyonel) → 200 LoginResponse
// Bearer anonim bir kullanıcıya aitse o kullanıcının verisi hesaba taşınır (pair/claim gibi),
// sunulan anahtar silinir. Her durumda bu cihaz için YENİ bir anahtar döner.
// Bearer başka bir hesaba aitse 409 logout_first.
export interface LoginRequest {
  email: string;
  password: string;
}
export type LoginResponse = RegisterResponse & AccountInfo;

// GET /api/auth/me  (auth) → AccountInfo
// POST /api/auth/password  (auth) { current, next } → 204
export interface PasswordChangeRequest {
  current: string;
  next: string;
}
// POST /api/auth/logout  (auth) → 204; sunulan cihaz anahtarını siler (veri hesapta kalır).

// POST /api/auth/reset/request  { email } → her zaman 204 (hesap var mı yok mu belli olmaz).
// Hesap varsa önceki kullanılmamış bağlantılar iptal edilir ve 30 dk geçerli bir bağlantı
// e-postalanır: {APP_URL}/app/sifre-yenile#token=<jeton>
export interface PasswordResetRequest {
  email: string;
}
// POST /api/auth/reset/confirm  { token, password }  (Bearer opsiyonel) → 200 LoginResponse
// Şifre değişir, jeton kullanılmış olur, hesabın TÜM cihaz anahtarları iptal edilir ve bu cihaz
// girişteki gibi bağlanır (anonim verisi hesaba katılır). Geçersiz/süresi dolmuş/kullanılmış jeton:
// 400 invalid_or_expired_token. Bearer başka bir hesaba aitse 409 logout_first.
export interface PasswordResetConfirmRequest {
  token: string;
  password: string;
}
/** Sıfırlama bağlantısının geçerlilik süresi (dakika) */
export const PASSWORD_RESET_TTL_MIN = 30;

// POST /api/sync  (auth)
export interface SyncRequest {
  /** Son başarılı pull'un cursor'u; ilk senkronda 0 */
  since: number;
  entries: SyncEntry[];
  settings: SyncSetting[];
  /** Eski istemciler göndermez → sunucu [] sayar. */
  beans?: SyncBean[];
}
export interface SyncResponse {
  /** since'ten sonra sunucuda değişen kayıtlar (bu istekte push edilenler dahil, LWW sonrası hali) */
  entries: SyncEntry[];
  settings: SyncSetting[];
  beans: SyncBean[];
  cursor: number;
}

// PUT /api/photos/:id  (auth, gövde: ham görsel, Content-Type: image/jpeg|image/png|image/webp, max 5 MB) → 204
// GET /api/photos/:id  (auth) → görsel baytları
// GET /api/health → { ok: true }
