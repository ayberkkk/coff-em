import { useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { AccountInfo } from '../../shared/sync';
import { db } from '../db/db';
import { META_ACCOUNT, refreshAccount } from '../db/auth';
import { META_KEY } from '../db/sync';

export interface AccountState {
  /** true = henüz Dexie'den okunuyor */
  loading: boolean;
  /** E-postalı hesap varsa bilgisi; anonimse null */
  account: (AccountInfo & { email: string }) | null;
}

// Oturum başına anahtar başına bir kez sunucuya sor (başka cihazda açılan hesabı da öğrenelim).
const asked = new Set<string>();

/** Hesap durumu. Önbellek (Dexie meta) çevrimdışı da çalışır; çevrimiçiyken bir kez tazelenir. */
export function useAccount(): AccountState {
  const data = useLiveQuery(async () => {
    const [acc, key] = await Promise.all([db.meta.get(META_ACCOUNT), db.meta.get(META_KEY)]);
    return { account: (acc?.value as AccountInfo | undefined) ?? null, key: key?.value as string | undefined };
  }, []);

  const key = data?.key;
  useEffect(() => {
    if (!key || asked.has(key)) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    asked.add(key);
    refreshAccount().catch(() => asked.delete(key));
  }, [key]);

  const acc = data?.account;
  return {
    loading: data === undefined,
    account: acc && acc.email ? (acc as AccountInfo & { email: string }) : null,
  };
}

/** Görünen ad: displayName → e-postanın @ öncesi. */
export const accountName = (a: Pick<AccountInfo, 'displayName' | 'email'>) =>
  a.displayName || (a.email ? a.email.split('@')[0] : '');
