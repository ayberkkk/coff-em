// İsteğe bağlı hesap: anonim kullanıcıya e-posta + şifre eklenir (veri aynı kalır).
// Giriş, eşleştirme gibi davranır: bu cihazın anonim verisi hesaba katılır, cihaz yeni anahtar alır.
// Çıkış: veri hesapta kalır, bu cihaz temizlenir ve sonraki senkronda yeni bir anonim kimlik alır.
import type { AccountInfo, LoginResponse, PasswordChangeRequest, PasswordResetConfirmRequest, PasswordResetRequest, SignupRequest } from '../../shared/sync';
import { getMeta, setMeta } from './db';
import { adoptIdentity, call, ensureIdentity, META_KEY, resolve, SyncError, syncNow, type SyncDeps } from './sync';

export const META_ACCOUNT = 'account';
/** Hoş geldin ekranı bir kez gösterilir (cihaza özel, senkronlanmaz). */
export const WELCOMED_KEY = 'coffem.welcomed';

export function isWelcomed(): boolean {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(WELCOMED_KEY) === '1';
  } catch {
    return true; // depolama kapalıysa ekranı zorlamayalım
  }
}
export function markWelcomed() {
  try {
    localStorage.setItem(WELCOMED_KEY, '1');
  } catch {
    // yok say
  }
}

/** Önbellekteki hesap bilgisi; undefined = henüz bilinmiyor. */
export const getAccount = (deps: SyncDeps = {}) => getMeta<AccountInfo>(META_ACCOUNT, resolve(deps).d);

/** Bu cihazdaki anonim hesaba e-posta + şifre ekler. Veriler ve cihaz anahtarı aynen kalır. */
export async function signup(req: SignupRequest, deps: SyncDeps = {}): Promise<AccountInfo> {
  const { d } = resolve(deps);
  const key = await ensureIdentity(deps);
  const r = await call<AccountInfo>(deps, '/auth/signup', { method: 'POST', key, body: JSON.stringify(req) });
  await setMeta(META_ACCOUNT, r, d);
  markWelcomed();
  // isAdmin yalnızca /auth/me'de: yeni hesabın yetkisi hemen bilinsin.
  const fresh = await refreshAccount(deps).catch(() => null);
  // Kayıtlar hemen yedeklensin; olmazsa arka plan senkronu halleder.
  await syncNow(deps).catch(() => undefined);
  return fresh ?? r;
}

/**
 * Hesaba giriş. Bu cihazdaki anonim kayıtlar hesaba katılır (sunucu birleştirir, yerelde
 * hepsi kirli işaretlenip yeniden gönderilir), cihaz anahtarı yenilenir.
 */
export async function login(email: string, password: string, deps: SyncDeps = {}): Promise<AccountInfo> {
  const { d } = resolve(deps);
  const oldKey = await getMeta<string>(META_KEY, d);
  const r = await call<LoginResponse>(deps, '/auth/login', {
    method: 'POST',
    key: oldKey,
    body: JSON.stringify({ email, password }),
  });
  return adoptLogin(r, deps);
}

/** Giriş yanıtını (giriş ya da şifre yenileme) bu cihaza uygular. */
async function adoptLogin(r: LoginResponse, deps: SyncDeps): Promise<AccountInfo> {
  await adoptIdentity(r, deps);
  const account: AccountInfo = { userId: r.userId, email: r.email, displayName: r.displayName };
  await setMeta(META_ACCOUNT, account, resolve(deps).d);
  markWelcomed();
  // isAdmin yalnızca /auth/me'de; ayrıca useAccount'un eşzamanlı tazelemesinin üzerine yazmasın.
  const fresh = await refreshAccount(deps).catch(() => null);
  await syncNow(deps).catch(() => undefined);
  return fresh ?? account;
}

/**
 * Şifre sıfırlama bağlantısı ister. Sunucu, hesap olsun olmasın aynı yanıtı verir;
 * arayüz de her zaman "gönderdik" der.
 */
export async function requestPasswordReset(email: string, deps: SyncDeps = {}): Promise<void> {
  const req: PasswordResetRequest = { email };
  await call<void>(deps, '/auth/reset/request', { method: 'POST', body: JSON.stringify(req) });
}

/**
 * E-postadaki jetonla yeni şifre belirler. Hesabın diğer tüm cihazları çıkış yapar; bu cihaz
 * girişteki gibi hesaba bağlanır (anonim kayıtları hesaba katılır, anahtar yenilenir).
 */
export async function confirmPasswordReset(token: string, password: string, deps: SyncDeps = {}): Promise<AccountInfo> {
  const oldKey = await getMeta<string>(META_KEY, resolve(deps).d);
  const req: PasswordResetConfirmRequest = { token, password };
  const r = await call<LoginResponse>(deps, '/auth/reset/confirm', { method: 'POST', key: oldKey, body: JSON.stringify(req) });
  return adoptLogin(r, deps);
}

/** Sunucudan güncel hesap bilgisi (anahtar yoksa null). */
export async function refreshAccount(deps: SyncDeps = {}): Promise<AccountInfo | null> {
  const { d } = resolve(deps);
  const key = await getMeta<string>(META_KEY, d);
  if (!key) return null;
  const r = await call<AccountInfo>(deps, '/auth/me', { key });
  await setMeta(META_ACCOUNT, r, d);
  return r;
}

export async function changePassword(req: PasswordChangeRequest, deps: SyncDeps = {}): Promise<void> {
  const key = await getMeta<string>(META_KEY, resolve(deps).d);
  if (!key) throw new SyncError('no key', 401, 'unauthorized');
  await call<void>(deps, '/auth/password', { method: 'POST', key, body: JSON.stringify(req) });
}

/** Henüz sunucuya gitmemiş kayıt sayısı (kayıt + kahve + ayar + fotoğraf). */
export async function pendingCount(deps: SyncDeps = {}): Promise<number> {
  const { d } = resolve(deps);
  const [e, b, s, p] = await Promise.all([
    d.entries.where('dirty').equals(1).count(),
    d.beans.where('dirty').equals(1).count(),
    d.settings.where('dirty').equals(1).count(),
    d.photos.where('uploaded').equals(0).count(),
  ]);
  return e + b + s + p;
}

export class PendingChangesError extends Error {
  constructor(readonly pending: number) {
    super(`${pending} değişiklik gönderilemedi`);
  }
}

/**
 * Çıkış. Önce bekleyen değişiklikler gönderilir; gönderilemezse PendingChangesError atılır
 * (force ile yine de çıkılabilir). Sonra bu cihazın anahtarı iptal edilir ve yerel veri silinir;
 * sonraki senkron yeni bir anonim kimlik açar.
 */
export async function logout(opts: { force?: boolean } & SyncDeps = {}): Promise<void> {
  const { force, ...deps } = opts;
  const { d } = resolve(deps);
  if (!force && (await pendingCount(deps)) > 0) {
    try {
      await syncNow(deps);
    } catch {
      // aşağıda sayılır
    }
    const left = await pendingCount(deps);
    if (left > 0) throw new PendingChangesError(left);
  }
  const key = await getMeta<string>(META_KEY, d);
  if (key) await call<void>(deps, '/auth/logout', { method: 'POST', key }).catch(() => undefined);
  await d.transaction('rw', [d.entries, d.beans, d.settings, d.photos, d.meta], async () => {
    await Promise.all([d.entries.clear(), d.beans.clear(), d.settings.clear(), d.photos.clear(), d.meta.clear()]);
  });
}

/** Kullanıcıya gösterilecek Türkçe hata. */
export function authErrorMessage(err: unknown, online = typeof navigator === 'undefined' || navigator.onLine !== false): string {
  if (!online || err instanceof TypeError) return 'İnternet yok — bağlanınca tekrar dene.';
  if (err instanceof SyncError) {
    switch (err.code) {
      case 'invalid_credentials':
        return 'E-posta veya şifre hatalı.';
      case 'email_taken':
        return 'Bu e-postayla zaten bir hesap var. Giriş yapmayı dene.';
      case 'already_has_account':
        return 'Bu cihaz zaten bir hesaba bağlı.';
      case 'logout_first':
        return 'Bu cihaz başka bir hesaba bağlı; önce çıkış yap.';
      case 'rate_limited':
        return 'Çok fazla deneme oldu. Birkaç dakika sonra tekrar dene.';
      case 'invalid_or_expired_token':
        return 'Bu bağlantının süresi dolmuş ya da daha önce kullanılmış. Yeni bir bağlantı iste.';
      case 'invalid_body':
        return 'Bilgileri kontrol edip tekrar dene.';
    }
    if (err.status === 429) return 'Çok fazla deneme oldu. Birkaç dakika sonra tekrar dene.';
  }
  return 'Bir şeyler ters gitti, birazdan tekrar dene.';
}
