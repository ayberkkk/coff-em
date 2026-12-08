-- Yönetici işlem kaydı: kim, ne zaman, kime ne yaptı.
-- Hedef üye silinse de kayıt kalsın diye users'a yabancı anahtar YOK; e-posta o anki hâliyle saklanır.
create table admin_audit (
  id            bigint generated always as identity primary key,
  admin_id      uuid,
  admin_email   text not null,
  action        text not null check (action in ('view_user', 'signout_user', 'delete_user')),
  target_id     uuid,
  target_email  text,
  created_at    timestamptz not null default now()
);
create index admin_audit_created on admin_audit (created_at desc);
