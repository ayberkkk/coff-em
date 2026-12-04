-- Coff'em ilk şema. Postgres 17 (gen_random_uuid yerleşik).

-- Tüm senkronlanan satırlar (entries, settings) bu global diziden rev alır.
-- İstemcinin cursor'u, gördüğü en büyük rev'dir.
create sequence sync_rev;

create table users (
  id         uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now()
);

-- Cihaz anahtarlarının yalnızca SHA-256 özeti saklanır.
create table device_keys (
  key_hash     bytea primary key,
  user_id      uuid not null references users(id) on delete cascade,
  created_at   timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);
create index device_keys_user on device_keys(user_id);

-- Eşleştirme kodları: özet + 10 dk ömür + tek kullanım.
create table pair_codes (
  code_hash  bytea primary key,
  user_id    uuid not null references users(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  used_at    timestamptz
);
create index pair_codes_expires on pair_codes(expires_at);

create table entries (
  id          uuid primary key,              -- istemci üretir
  user_id     uuid not null references users(id) on delete cascade,
  name        text not null,
  drink_id    text,
  recipe_id   text,
  place_kind  text not null check (place_kind in ('home', 'cafe')),
  cafe_name   text,
  bean        text,
  region_id   text,
  photo_id    uuid,
  rating      smallint not null check (rating between 1 and 5),
  taste       jsonb,
  tags        text[] not null default '{}',
  note        text,
  caffeine_mg int not null default 0,
  favorite    boolean not null default false,
  never_again boolean not null default false,
  created_at  bigint not null,               -- epoch ms (istemci saati)
  updated_at  bigint not null,               -- epoch ms, LWW anahtarı
  deleted_at  bigint,                        -- yumuşak silme
  rev         bigint not null default nextval('sync_rev')
);
create index entries_user_rev on entries(user_id, rev);

create table settings (
  user_id    uuid not null references users(id) on delete cascade,
  key        text not null,
  value      jsonb,
  updated_at bigint not null,
  rev        bigint not null default nextval('sync_rev'),
  primary key (user_id, key)
);
create index settings_user_rev on settings(user_id, rev);

create table photos (
  user_id    uuid not null references users(id) on delete cascade,
  id         uuid not null,
  mime       text not null check (mime in ('image/jpeg', 'image/png', 'image/webp')),
  bytes      bytea not null check (octet_length(bytes) <= 5242880),
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);
