-- Hesaplar: anonim kullanıcıya isteğe bağlı e-posta + şifre eklenir (veri aynı users satırında kalır).
-- E-posta her zaman küçük harfle saklanır (citext eklentisine gerek yok); NULL = anonim kullanıcı.
-- password_hash: "scrypt$N$r$p$<salt b64url>$<hash b64url>" (parametreler hash'in içinde).
alter table users
  add column email               text,
  add column password_hash       text,
  add column password_updated_at timestamptz,
  add column display_name        text;

alter table users
  add constraint users_email_lower check (email is null or (email = lower(email) and char_length(email) between 3 and 254)),
  add constraint users_email_has_password check ((email is null) = (password_hash is null)),
  add constraint users_display_name_len check (display_name is null or char_length(display_name) between 1 and 40);

-- NULL'lar çakışmaz: birden çok anonim kullanıcı olabilir.
create unique index users_email_key on users (email);
