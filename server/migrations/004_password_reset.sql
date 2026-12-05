-- Şifre sıfırlama: e-postayla gönderilen tek kullanımlık bağlantı.
-- Ham jeton (32 bayt rastgele, base64url) asla saklanmaz; yalnızca SHA-256 özeti.
-- Geçerlilik 30 dakika (uygulama koyar); kullanılan ya da yenisi istenen jeton used_at alır / silinir.
create table password_resets (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references users(id) on delete cascade,
  token_hash  bytea not null unique,
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null,
  used_at     timestamptz,
  request_ip  text
);
create index password_resets_user_id on password_resets(user_id);
