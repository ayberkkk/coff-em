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
