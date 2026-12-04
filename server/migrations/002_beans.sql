-- Kahvelerim: kullanıcının kendi çekirdekleri. entries ile aynı model:
-- istemci üretir id, yumuşak silme (deleted_at), LWW (updated_at), rev global sync_rev dizisinden.
create table beans (
  id          uuid primary key,              -- istemci üretir
  user_id     uuid not null references users(id) on delete cascade,
  name        text not null,
  roaster     text,
  region_id   text,
  origin      text,
  process     text,
  roast       text not null check (roast in ('light', 'medium', 'dark')),
  notes       text[] not null default '{}',
  acidity     smallint not null check (acidity between 1 and 5),
  body        smallint not null check (body between 1 and 5),
  sweetness   smallint not null check (sweetness between 1 and 5),
  bitterness  smallint not null check (bitterness between 1 and 5),
  finished    boolean not null default false,
  created_at  bigint not null,               -- epoch ms (istemci saati)
  updated_at  bigint not null,               -- epoch ms, LWW anahtarı
  deleted_at  bigint,                        -- yumuşak silme
  rev         bigint not null default nextval('sync_rev')
);
create index beans_user_rev on beans(user_id, rev);
