import Dexie, { type EntityTable } from 'dexie';
import type { SyncBean, SyncEntry } from '../../shared/sync';
import type { Equipment } from '../content/types';
import type { PantryItem } from '../content/pantry';

/** 1 = sunucuya gönderilmeyi bekliyor. (IndexedDB boolean indeksleyemez, bu yüzden sayı.) */
export type Dirty = 0 | 1;

export type LocalEntry = SyncEntry & { dirty: Dirty };
export type LocalBean = SyncBean & { dirty: Dirty };

export interface PhotoRecord {
  id: string;
  blob: Blob;
  createdAt: number;
  /** 0 = henüz yüklenmedi */
  uploaded: Dirty;
}

export interface SettingRecord<T = unknown> {
  key: string;
  value: T;
  updatedAt: number;
  dirty: Dirty;
}

/** Senkron durumu, cihaz kimliği vb. — senkronlanmaz. */
export interface MetaRecord<T = unknown> {
  key: string;
  value: T;
}

export class CoffemDB extends Dexie {
  entries!: EntityTable<LocalEntry, 'id'>;
  beans!: EntityTable<LocalBean, 'id'>;
  photos!: EntityTable<PhotoRecord, 'id'>;
  settings!: EntityTable<SettingRecord, 'key'>;
  meta!: EntityTable<MetaRecord, 'key'>;

  constructor(name = 'coffem') {
    super(name);
    this.version(1).stores({
      entries: 'id, createdAt, updatedAt, drinkId, recipeId, rating, dirty',
      photos: 'id, uploaded',
      settings: 'key, dirty',
      meta: 'key',
    });
    // v2: Kahvelerim (kullanıcının kendi çekirdekleri)
    this.version(2).stores({
      beans: 'id, createdAt, updatedAt, dirty',
    });
  }
}

export const db = new CoffemDB();

export interface Settings {
  caffeineLimitMg: number;
  /** Ekipmanlarım ('none' hariç) */
  equipment: Exclude<Equipment, 'none'>[];
  /** Mutfağındakiler; null = henüz sorulmadı */
  pantry: PantryItem[] | null;
}

export const DEFAULT_SETTINGS: Settings = {
  caffeineLimitMg: 400,
  equipment: [],
  pantry: null,
};

export type SettingKey = keyof Settings;

export async function getSetting<K extends SettingKey>(key: K, d: CoffemDB = db): Promise<Settings[K]> {
  const rec = await d.settings.get(key);
  return (rec?.value as Settings[K]) ?? DEFAULT_SETTINGS[key];
}

export async function setSetting<K extends SettingKey>(key: K, value: Settings[K], d: CoffemDB = db) {
  await d.settings.put({ key, value, updatedAt: Date.now(), dirty: 1 });
}

export async function getMeta<T>(key: string, d: CoffemDB = db): Promise<T | undefined> {
  return (await d.meta.get(key))?.value as T | undefined;
}

export async function setMeta<T>(key: string, value: T, d: CoffemDB = db) {
  await d.meta.put({ key, value });
}
