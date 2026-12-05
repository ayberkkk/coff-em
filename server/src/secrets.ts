import { createHash, randomBytes } from 'node:crypto';

export const sha256 = (s: string) => createHash('sha256').update(s, 'utf8').digest();

/** 32 bayt rastgele → 43 karakter base64url. */
export const newDeviceKey = () => randomBytes(32).toString('base64url');

/** 0/O ve 1/I yok: 8 rakam (2-9) + 24 harf = 32 sembol, her karakter 5 bit. */
export const PAIR_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const PAIR_LEN = 8; // 40 bit

/** "COFF-7K2M-9QXT" biçiminde kod ve özetlenecek normal hali ("7K2M9QXT"). */
export function newPairCode(): { code: string; normalized: string } {
  // 256 % 32 === 0 → modulo yanlılığı yok
  const normalized = Array.from(randomBytes(PAIR_LEN), (b) => PAIR_ALPHABET[b & 31]).join('');
  return { code: `COFF-${normalized.slice(0, 4)}-${normalized.slice(4)}`, normalized };
}

/** Kullanıcı girişini normalleştirir: büyük harf, ayraç/boşluk yok, "COFF" öneki isteğe bağlı. */
export function normalizePairCode(input: string): string | null {
  let s = input.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (s.length === PAIR_LEN + 4 && s.startsWith('COFF')) s = s.slice(4);
  if (s.length !== PAIR_LEN) return null;
  for (const ch of s) if (!PAIR_ALPHABET.includes(ch)) return null;
  return s;
}

/** Şifre sıfırlama jetonu: 32 bayt rastgele → 43 karakter base64url (yalnızca SHA-256 özeti saklanır). */
export const newResetToken = () => randomBytes(32).toString('base64url');
