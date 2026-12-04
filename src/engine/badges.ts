// Rozetler — günlük kayıtlarından türetilen, saf (yan etkisiz) başarımlar.
import type { Entry, Equipment, Recipe } from '../content/types';
import type { CoffeeIconName } from '../art/CoffeeIcons';

/** CoffeeIcon setinde olmayan, yalnızca BadgeArt'ın çizdiği semboller. */
export type BadgeGlyph = 'moon';
export type BadgeIcon = CoffeeIconName | BadgeGlyph;

export type BadgeId =
  | 'ilk-fincan'
  | 'haftalik-rituel'
  | 'ayin-kahvecisi'
  | 'kasif'
  | 'dunya-turu'
  | 'ev-baristasi'
  | 'kafe-avcisi'
  | 'cezve-ustasi'
  | 'v60-sevdalisi'
  | 'moka-meraklisi'
  | 'french-press-dostu'
  | 'elestirmen'
  | 'gece-kusu'
  | 'erken-kalkan';

export interface Badge {
  id: BadgeId;
  title: string;
  description: string;
  unlocked: boolean;
  /** Açıldıysa current === target. Açılmadıysa şu anki ilerleme (0…target-1). */
  progress: { current: number; target: number };
  /** Eşiği geçiren kaydın createdAt'i. */
  unlockedAt?: number;
  icon: BadgeIcon;
}

/** Gece kuşu: 22.00–03.59; erken kalkan: 04.00–06.59 (yerel saat). */
export const NIGHT_FROM_HOUR = 22;
export const NIGHT_UNTIL_HOUR = 4;
export const EARLY_BEFORE_HOUR = 7;

/** Yerel takvim gününün sıra numarası (DST'den etkilenmez). */
export function localDayNumber(t: number | Date): number {
  const d = new Date(t);
  return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);
}

const monthKey = (t: number | Date) => {
  const d = new Date(t);
  return d.getFullYear() * 12 + d.getMonth();
};

const norm = (s: string) => s.trim().toLocaleLowerCase('tr-TR').replace(/\s+/g, ' ');

/**
 * Her rozet artımlı bir izleyici: kayıtlar createdAt sırasıyla `add`'e verilir,
 * `add` güncel skoru döndürür; skor ilk kez hedefe ulaştığında rozet o kayıtla açılır.
 * `live` verilmişse, kilitli rozetin ilerlemesi son skor yerine buradan gelir
 * (ör. seri bozulduysa 0, bu ayın sayısı).
 */
interface Tracker {
  add(e: Entry): number;
  live?(now: Date): number;
}

interface BadgeDef {
  id: BadgeId;
  title: string;
  description: string;
  icon: BadgeIcon;
  target: number;
  make(ctx: Ctx): Tracker;
}

interface Ctx {
  equipmentOf(e: Entry): Equipment | undefined;
}

function counter(pred: (e: Entry, ctx: Ctx) => boolean) {
  return (ctx: Ctx): Tracker => {
    let n = 0;
    return { add: (e) => (pred(e, ctx) ? ++n : n) };
  };
}

function distinct(key: (e: Entry) => string | undefined) {
  return (): Tracker => {
    const seen = new Set<string>();
    return {
      add(e) {
        const k = key(e);
        if (k) seen.add(k);
        return seen.size;
      },
    };
  };
}

function streak(): Tracker {
  let lastDay: number | undefined;
  let run = 0;
  let best = 0;
  return {
    add(e) {
      const day = localDayNumber(e.createdAt);
      if (lastDay === undefined || day - lastDay > 1) run = 1;
      else if (day - lastDay === 1) run += 1;
      // aynı gün: seri değişmez
      lastDay = day;
      best = Math.max(best, run);
      return best;
    },
    live(now) {
      if (lastDay === undefined) return 0;
      // Bugün henüz kayıt yoksa dünkü seri hâlâ yaşıyor.
      return localDayNumber(now) - lastDay <= 1 ? run : 0;
    },
  };
}

function perMonth(): Tracker {
  const counts = new Map<number, number>();
  return {
    add(e) {
      const k = monthKey(e.createdAt);
      const n = (counts.get(k) ?? 0) + 1;
      counts.set(k, n);
      return n;
    },
    live: (now) => counts.get(monthKey(now)) ?? 0,
  };
}

const hourOf = (e: Entry) => new Date(e.createdAt).getHours();

const withEquipment = (eq: Equipment) => counter((e, ctx) => ctx.equipmentOf(e) === eq);

export const BADGE_DEFS: readonly BadgeDef[] = [
  {
    id: 'ilk-fincan',
    title: 'İlk fincan',
    description: 'Günlüğüne ilk kahveni yaz. Her hikâye bir fincanla başlar.',
    icon: 'cup',
    target: 1,
    make: counter(() => true),
  },
  {
    id: 'haftalik-rituel',
    title: 'Haftalık ritüel',
    description: '7 gün üst üste en az bir kahve kaydet. Ritüel dediğin böyle olur.',
    icon: 'heart-cup',
    target: 7,
    make: streak,
  },
  {
    id: 'ayin-kahvecisi',
    title: 'Ayın kahvecisi',
    description: 'Aynı ay içinde 30 kahve kaydet. Bu ay da kahvesiz geçmedi!',
    icon: 'beans-bag',
    target: 30,
    make: perMonth,
  },
  {
    id: 'kasif',
    title: 'Kâşif',
    description: '5 farklı içecek dene. Damağın yeni tatlara açık.',
    icon: 'bean',
    target: 5,
    make: distinct((e) => e.drinkId ?? (e.name ? `ad:${norm(e.name)}` : undefined)),
  },
  {
    id: 'dunya-turu',
    title: 'Dünya turu',
    description: '3 farklı bölgenin çekirdeğini tat. Fincanla dünyayı geziyorsun.',
    icon: 'map-pin-bean',
    target: 3,
    make: distinct((e) => e.regionId),
  },
  {
    id: 'ev-baristasi',
    title: 'Ev baristası',
    description: 'Evde 10 kahve hazırla. Mutfağın artık küçük bir kahveci.',
    icon: 'kettle',
    target: 10,
    make: counter((e) => e.place.kind === 'home'),
  },
  {
    id: 'kafe-avcisi',
    title: 'Kafe avcısı',
    description: '5 farklı kafede kahve iç. Şehrin kahve haritası sende.',
    icon: 'takeaway',
    target: 5,
    make: distinct((e) => (e.place.kind === 'cafe' && e.place.name.trim() ? norm(e.place.name) : undefined)),
  },
  {
    id: 'cezve-ustasi',
    title: 'Cezve ustası',
    description: 'Cezveyle 5 kahve pişir. Köpüğün dillere destan olsun.',
    icon: 'cezve',
    target: 5,
    make: withEquipment('cezve'),
  },
  {
    id: 'v60-sevdalisi',
    title: 'V60 sevdalısı',
    description: 'V60 ile 5 kez demle. Yavaş dökmenin keyfini çıkar.',
    icon: 'v60',
    target: 5,
    make: withEquipment('v60'),
  },
  {
    id: 'moka-meraklisi',
    title: 'Moka meraklısı',
    description: 'Moka potla 5 kahve yap. O fokurtuyu artık tanıyorsun.',
    icon: 'moka',
    target: 5,
    make: withEquipment('moka'),
  },
  {
    id: 'french-press-dostu',
    title: 'French press dostu',
    description: 'French press ile 5 kahve demle. Sabırla bastır, keyifle iç.',
    icon: 'frenchpress',
    target: 5,
    make: withEquipment('frenchpress'),
  },
  {
    id: 'elestirmen',
    title: 'Eleştirmen',
    description: '10 kaydına tat notu ekle. Damağın konuşuyor, sen yazıyorsun.',
    icon: 'floral',
    target: 10,
    make: counter((e) => !!e.taste || e.tags.length > 0),
  },
  {
    id: 'gece-kusu',
    title: 'Gece kuşu',
    description: "Saat 22.00'den sonra bir kahve kaydet. Uykudan önce son fincan!",
    icon: 'moon',
    target: 1,
    make: counter((e) => {
      const h = hourOf(e);
      return h >= NIGHT_FROM_HOUR || h < NIGHT_UNTIL_HOUR;
    }),
  },
  {
    id: 'erken-kalkan',
    title: 'Erken kalkan',
    description: "Sabah 07.00'den önce kahveni iç. Güneşle birlikte uyananlardansın.",
    icon: 'wake',
    target: 1,
    make: counter((e) => {
      const h = hourOf(e);
      return h >= NIGHT_UNTIL_HOUR && h < EARLY_BEFORE_HOUR;
    }),
  },
];

/**
 * Tüm rozetleri hesaplar. `now`'dan sonraki kayıtlar yok sayılır; `now` ayrıca kilitli
 * rozetlerde canlı ilerleme için kullanılır (süren seri, bu ayın kayıt sayısı).
 */
export function computeBadges(entries: Entry[], recipes: Recipe[], now: Date): Badge[] {
  const byId = new Map(recipes.map((r) => [r.id, r]));
  const ctx: Ctx = { equipmentOf: (e) => (e.recipeId ? byId.get(e.recipeId)?.equipment : undefined) };
  const cutoff = now.getTime();
  const sorted = entries.filter((e) => e.createdAt <= cutoff).sort((a, b) => a.createdAt - b.createdAt);

  return BADGE_DEFS.map((def) => {
    const t = def.make(ctx);
    let score = 0;
    let unlockedAt: number | undefined;
    for (const e of sorted) {
      score = t.add(e);
      if (unlockedAt === undefined && score >= def.target) unlockedAt = e.createdAt;
    }
    const unlocked = unlockedAt !== undefined;
    const current = unlocked ? def.target : Math.min(def.target, t.live ? t.live(now) : score);
    const badge: Badge = {
      id: def.id,
      title: def.title,
      description: def.description,
      unlocked,
      progress: { current, target: def.target },
      icon: def.icon,
    };
    if (unlocked) badge.unlockedAt = unlockedAt;
    return badge;
  });
}
