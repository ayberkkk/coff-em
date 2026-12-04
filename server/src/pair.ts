import type { Tx } from './db';
import { lockUser } from './sync';


/**
 * Eski (anonim) kullanıcının tüm verisini hedef kullanıcıya taşır. Çağıran transaction içindedir.
 * - entries, beans: id global PK olduğu için çakışma olamaz; user_id değişir, yeni rev alır.
 * - settings: aynı key'de updated_at büyük olan kalır; taşınan satır yeni rev alır.
 * - photos: aynı id'de hedefinki kalır (fotoğraflar id başına değişmez).
 */
export async function mergeUsers(tx: Tx, fromUser: string, toUser: string) {
  // Kilitleri sabit sırayla al (kilitlenme olmasın).
  for (const u of [fromUser, toUser].sort()) await lockUser(tx, u);

  await tx`
    update entries set user_id = ${toUser}, rev = nextval('sync_rev')
    where user_id = ${fromUser}`;
  await tx`
    update beans set user_id = ${toUser}, rev = nextval('sync_rev')
    where user_id = ${fromUser}`;

  // Hedefte daha yeni/eşit olan ayarlar: eskisini at.
  await tx`
    delete from settings o using settings t
    where o.user_id = ${fromUser} and t.user_id = ${toUser} and t.key = o.key
      and t.updated_at >= o.updated_at`;
  // Kalan eski ayarlar hedefinkinden yeni: hedefinkini sil, eskisini taşı.
  await tx`
    delete from settings t using settings o
    where t.user_id = ${toUser} and o.user_id = ${fromUser} and o.key = t.key`;
  await tx`
    update settings set user_id = ${toUser}, rev = nextval('sync_rev')
    where user_id = ${fromUser}`;

  await tx`
    delete from photos o using photos t
    where o.user_id = ${fromUser} and t.user_id = ${toUser} and t.id = o.id`;
  await tx`update photos set user_id = ${toUser} where user_id = ${fromUser}`;
}

/**
 * Anonim kullanıcıyı hedefe katar (eşleştirme claim'i ve hesaba giriş ortak yolu):
 * veri taşınır, sunulan cihaz anahtarı silinir (istemci yenisini alır), eski kullanıcının
 * diğer cihaz anahtarları hedefe bağlanır, boş kalan eski kullanıcı silinir.
 */
export async function absorbUser(tx: Tx, fromUser: string, presentedKeyHash: Buffer, toUser: string) {
  await mergeUsers(tx, fromUser, toUser);
  await tx`delete from device_keys where key_hash = ${presentedKeyHash}`;
  await tx`update device_keys set user_id = ${toUser} where user_id = ${fromUser}`;
  await tx`delete from users where id = ${fromUser}`;
}
