import { z } from 'zod';

export const MAX_ENTRIES_PER_SYNC = 500;
export const MAX_SETTINGS_PER_SYNC = 100;
export const MAX_BEANS_PER_SYNC = 500;

const ms = z.number().int().min(0).max(8.64e15);
const optText = (max: number) => z.string().max(max).nullish();
const axis = z.number().min(0).max(5);

const place = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('home') }),
  z.object({ kind: z.literal('cafe'), name: z.string().max(200) }),
]);

export const syncEntrySchema = z.object({
  id: z.uuid(),
  createdAt: ms,
  updatedAt: ms,
  deletedAt: ms.nullish(),
  name: z.string().max(200),
  drinkId: optText(100),
  recipeId: optText(100),
  place,
  bean: optText(200),
  regionId: optText(100),
  photoId: z.uuid().nullish(),
  rating: z.number().int().min(1).max(5),
  taste: z.object({ acidity: axis, body: axis, sweetness: axis, bitterness: axis }).nullish(),
  tags: z.array(z.string().max(40)).max(30),
  note: optText(5000),
  caffeineMg: z.number().min(0).max(10_000),
  favorite: z.boolean(),
  neverAgain: z.boolean(),
});
export type SyncEntryInput = z.infer<typeof syncEntrySchema>;

const level = z.number().int().min(1).max(5);

export const syncBeanSchema = z.object({
  id: z.uuid(),
  createdAt: ms,
  updatedAt: ms,
  deletedAt: ms.nullish(),
  name: z.string().min(1).max(200),
  roaster: optText(200),
  regionId: optText(100),
  origin: optText(200),
  process: optText(100),
  roast: z.enum(['light', 'medium', 'dark']),
  notes: z.array(z.string().max(60)).max(30),
  profile: z.object({ acidity: level, body: level, sweetness: level, bitterness: level }),
  finished: z.boolean(),
});
export type SyncBeanInput = z.infer<typeof syncBeanSchema>;

export const syncSettingSchema = z.object({
  key: z.string().min(1).max(100),
  value: z.unknown().refine((v) => JSON.stringify(v ?? null).length <= 10_000, 'value too large'),
  updatedAt: ms,
});

export const syncRequestSchema = z.object({
  since: z.number().int().min(0),
  entries: z.array(syncEntrySchema).max(MAX_ENTRIES_PER_SYNC),
  settings: z.array(syncSettingSchema).max(MAX_SETTINGS_PER_SYNC),
  // Eski istemciler beans göndermez.
  beans: z.array(syncBeanSchema).max(MAX_BEANS_PER_SYNC).default([]),
});

export const pairClaimSchema = z.object({ code: z.string().max(64) });

// --- Hesaplar ---
const PASSWORD_MIN = 8;
const PASSWORD_MAX = 128;

/** Boşlukları kırp, küçük harfe çevir; biçim zod ile. */
export const emailSchema = z
  .string()
  .trim()
  .max(254)
  .transform((s) => s.toLowerCase())
  .pipe(z.email());

const password = z.string().min(PASSWORD_MIN).max(PASSWORD_MAX);

const displayName = z
  .string()
  .trim()
  .max(40)
  .nullish()
  .transform((s) => (s ? s : null));

export const signupSchema = z.object({ email: emailSchema, password, displayName });
// Girişte uzunluk alt sınırı yok (eski kurallarla açılmış hesaplar da girebilsin); yalnız üst sınır.
export const loginSchema = z.object({ email: emailSchema, password: z.string().min(1).max(PASSWORD_MAX) });
export const passwordChangeSchema = z.object({ current: z.string().min(1).max(PASSWORD_MAX), next: password });
export const passwordResetRequestSchema = z.object({ email: emailSchema });
// Jetonun biçimi uygulamada denetlenir (biçimsiz jeton da invalid_or_expired_token alır).
export const passwordResetConfirmSchema = z.object({ token: z.string().min(1).max(200), password });
