import type { SyncBean, SyncEntry, SyncResponse, SyncSetting } from '../../shared/sync';
import type { Sql, Tx } from './db';
import type { SyncBeanInput, SyncEntryInput } from './schemas';


interface EntryRow {
  id: string;
  name: string;
  drink_id: string | null;
  recipe_id: string | null;
  place_kind: 'home' | 'cafe';
  cafe_name: string | null;
  bean: string | null;
  region_id: string | null;
  photo_id: string | null;
  rating: number;
  taste: SyncEntry['taste'] | null;
  tags: string[];
  note: string | null;
  caffeine_mg: number;
  favorite: boolean;
  never_again: boolean;
  created_at: number;
  updated_at: number;
  deleted_at: number | null;
  rev: number;
}

interface BeanRow {
  id: string;
  name: string;
  roaster: string | null;
  region_id: string | null;
  origin: string | null;
  process: string | null;
  roast: SyncBean['roast'];
  notes: string[];
  acidity: number;
  body: number;
  sweetness: number;
  bitterness: number;
  finished: boolean;
  created_at: number;
  updated_at: number;
  deleted_at: number | null;
  rev: number;
}

interface SettingRow {
  key: string;
  value: unknown;
  updated_at: number;
  rev: number;
}

/** Aynı kullanıcının yazma+okuma işlemlerini sıraya sokar; böylece rev'ler commit sırasıyla görünür
 *  ve bir cihazın cursor'u eşzamanlı bir yazmayı "atlayamaz". */
export async function lockUser(tx: Tx, userId: string) {
  await tx`select pg_advisory_xact_lock(hashtextextended(${userId}, 0))`;
}

/** Aynı id birden çok kez gelirse updatedAt'i en büyük olanı tut (ON CONFLICT aynı satırı iki kez güncelleyemez). */
function latestBy<T extends { updatedAt: number }>(items: T[], key: (t: T) => string): T[] {
  const m = new Map<string, T>();
  for (const it of items) {
    const prev = m.get(key(it));
    if (!prev || it.updatedAt > prev.updatedAt) m.set(key(it), it);
  }
  return [...m.values()];
}

function toRow(userId: string, e: SyncEntryInput) {
  return {
    id: e.id,
    user_id: userId,
    name: e.name,
    drink_id: e.drinkId ?? null,
    recipe_id: e.recipeId ?? null,
    place_kind: e.place.kind,
    cafe_name: e.place.kind === 'cafe' ? e.place.name : null,
    bean: e.bean ?? null,
    region_id: e.regionId ?? null,
    photo_id: e.photoId ?? null,
    rating: e.rating,
    taste: e.taste ?? null,
    tags: e.tags,
    note: e.note ?? null,
    caffeine_mg: Math.round(e.caffeineMg),
    favorite: e.favorite,
    never_again: e.neverAgain,
    created_at: e.createdAt,
    updated_at: e.updatedAt,
    deleted_at: e.deletedAt ?? null,
  };
}

export function fromRow(r: EntryRow): SyncEntry {
  const e: SyncEntry = {
    id: r.id,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    deletedAt: r.deleted_at,
    name: r.name,
    place: r.place_kind === 'cafe' ? { kind: 'cafe', name: r.cafe_name ?? '' } : { kind: 'home' },
    rating: r.rating as SyncEntry['rating'],
    tags: r.tags as SyncEntry['tags'],
    caffeineMg: r.caffeine_mg,
    favorite: r.favorite,
    neverAgain: r.never_again,
  };
  if (r.drink_id != null) e.drinkId = r.drink_id;
  if (r.recipe_id != null) e.recipeId = r.recipe_id;
  if (r.bean != null) e.bean = r.bean;
  if (r.region_id != null) e.regionId = r.region_id;
  if (r.photo_id != null) e.photoId = r.photo_id;
  if (r.taste != null) e.taste = r.taste;
  if (r.note != null) e.note = r.note;
  return e;
}

function beanToRow(userId: string, b: SyncBeanInput) {
  return {
    id: b.id,
    user_id: userId,
    name: b.name,
    roaster: b.roaster ?? null,
    region_id: b.regionId ?? null,
    origin: b.origin ?? null,
    process: b.process ?? null,
    roast: b.roast,
    notes: b.notes,
    acidity: b.profile.acidity,
    body: b.profile.body,
    sweetness: b.profile.sweetness,
    bitterness: b.profile.bitterness,
    finished: b.finished,
    created_at: b.createdAt,
    updated_at: b.updatedAt,
    deleted_at: b.deletedAt ?? null,
  };
}

export function beanFromRow(r: BeanRow): SyncBean {
  const b: SyncBean = {
    id: r.id,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    deletedAt: r.deleted_at,
    name: r.name,
    roast: r.roast,
    notes: r.notes,
    profile: { acidity: r.acidity, body: r.body, sweetness: r.sweetness, bitterness: r.bitterness },
    finished: r.finished,
  };
  if (r.roaster != null) b.roaster = r.roaster;
  if (r.region_id != null) b.regionId = r.region_id;
  if (r.origin != null) b.origin = r.origin;
  if (r.process != null) b.process = r.process;
  return b;
}

const BEAN_COLS = [
  'id', 'user_id', 'name', 'roaster', 'region_id', 'origin', 'process', 'roast', 'notes',
  'acidity', 'body', 'sweetness', 'bitterness', 'finished', 'created_at', 'updated_at', 'deleted_at',
] as const;

const ENTRY_COLS = [
  'id', 'user_id', 'name', 'drink_id', 'recipe_id', 'place_kind', 'cafe_name', 'bean', 'region_id',
  'photo_id', 'rating', 'taste', 'tags', 'note', 'caffeine_mg', 'favorite', 'never_again',
  'created_at', 'updated_at', 'deleted_at',
] as const;

export async function runSync(
  sql: Sql,
  userId: string,
  req: {
    since: number;
    entries: SyncEntryInput[];
    settings: { key: string; value?: unknown; updatedAt: number }[];
    beans?: SyncBeanInput[];
  },
): Promise<SyncResponse> {
  const entries = latestBy(req.entries, (e) => e.id);
  const beans = latestBy(req.beans ?? [], (b) => b.id);
  const settings = latestBy(req.settings, (s) => s.key);

  return sql.begin(async (tx) => {
    await lockUser(tx, userId);

    if (entries.length) {
      const rows = entries.map((e) => {
        const r = toRow(userId, e);
        return { ...r, taste: r.taste === null ? null : tx.json(r.taste as never) };
      });
      // Başka kullanıcıya ait bir id ile çakışırsa WHERE false olur → satır sessizce yok sayılır.
      await tx`
        insert into entries ${tx(rows as never, ...ENTRY_COLS)}
        on conflict (id) do update set
          name = excluded.name, drink_id = excluded.drink_id, recipe_id = excluded.recipe_id,
          place_kind = excluded.place_kind, cafe_name = excluded.cafe_name, bean = excluded.bean,
          region_id = excluded.region_id, photo_id = excluded.photo_id, rating = excluded.rating,
          taste = excluded.taste, tags = excluded.tags, note = excluded.note,
          caffeine_mg = excluded.caffeine_mg, favorite = excluded.favorite,
          never_again = excluded.never_again, created_at = excluded.created_at,
          updated_at = excluded.updated_at, deleted_at = excluded.deleted_at,
          rev = nextval('sync_rev')
        where entries.user_id = excluded.user_id and excluded.updated_at > entries.updated_at`;
    }

    if (beans.length) {
      const rows = beans.map((b) => beanToRow(userId, b));
      // entries ile aynı: başka kullanıcının id'si → WHERE false, satır yok sayılır.
      await tx`
        insert into beans ${tx(rows as never, ...BEAN_COLS)}
        on conflict (id) do update set
          name = excluded.name, roaster = excluded.roaster, region_id = excluded.region_id,
          origin = excluded.origin, process = excluded.process, roast = excluded.roast,
          notes = excluded.notes, acidity = excluded.acidity, body = excluded.body,
          sweetness = excluded.sweetness, bitterness = excluded.bitterness,
          finished = excluded.finished, created_at = excluded.created_at,
          updated_at = excluded.updated_at, deleted_at = excluded.deleted_at,
          rev = nextval('sync_rev')
        where beans.user_id = excluded.user_id and excluded.updated_at > beans.updated_at`;
    }

    if (settings.length) {
      const rows = settings.map((s) => ({
        user_id: userId,
        key: s.key,
        value: tx.json((s.value ?? null) as never),
        updated_at: s.updatedAt,
      }));
      await tx`
        insert into settings ${tx(rows as never, 'user_id', 'key', 'value', 'updated_at')}
        on conflict (user_id, key) do update set
          value = excluded.value, updated_at = excluded.updated_at, rev = nextval('sync_rev')
        where excluded.updated_at > settings.updated_at`;
    }

    // since'ten sonra değişenler + bu istekte push edilip LWW'yi kaybedenlerin güncel hali
    // (istemci kendi eski kopyasını kirli sanmasın diye).
    const pushedIds = entries.map((e) => e.id);
    const pushedKeys = settings.map((s) => s.key);
    const outEntries = await tx<EntryRow[]>`
      select * from entries
      where user_id = ${userId} and (rev > ${req.since} or id = any(${pushedIds}::uuid[]))
      order by rev`;
    const outSettings = await tx<SettingRow[]>`
      select key, value, updated_at, rev from settings
      where user_id = ${userId} and (rev > ${req.since} or key = any(${pushedKeys}::text[]))
      order by rev`;

    const pushedBeanIds = beans.map((b) => b.id);
    const outBeans = await tx<BeanRow[]>`
      select * from beans
      where user_id = ${userId} and (rev > ${req.since} or id = any(${pushedBeanIds}::uuid[]))
      order by rev`;

    let cursor = req.since;
    for (const r of [...outEntries, ...outSettings, ...outBeans]) if (r.rev > cursor) cursor = r.rev;

    return {
      entries: outEntries.map(fromRow),
      beans: outBeans.map(beanFromRow),
      settings: outSettings.map((s): SyncSetting => ({ key: s.key, value: s.value, updatedAt: s.updated_at })),
      cursor,
    };
  });
}
