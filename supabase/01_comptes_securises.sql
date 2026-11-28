-- ════════════════════════════════════════════════════════════════════
-- Brevet Booster · Étape 1 : comptes sécurisés
--
-- Crée un vrai compte Supabase Auth pour chaque utilisateur existant,
-- avec le MÊME identifiant (id), le MÊME nom d'utilisateur et le MÊME
-- mot de passe. Les mots de passe sont stockés chiffrés (bcrypt).
--
-- Ce script ne modifie AUCUNE règle d'accès : l'ancien site continue
-- de fonctionner tant que l'étape 2 n'a pas été lancée.
-- Il peut être relancé sans risque (il met simplement à jour).
-- ════════════════════════════════════════════════════════════════════

-- Identifiant → adresse technique (jamais utilisée pour envoyer d'e-mail).
-- Le site fait exactement la même conversion côté navigateur.
create or replace function public.bb_email(p_username text) returns text
language sql immutable as $$
  select encode(convert_to(lower(trim(p_username)), 'UTF8'), 'hex') || '@eleves.brevet-booster.invalid'
$$;

-- Vrai si la personne connectée est un administrateur actif.
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.users where id = auth.uid() and role = 'admin' and coalesce(active, true))
$$;

-- Crée ou met à jour le compte Auth d'un utilisateur (usage interne).
create or replace function public.bb_upsert_auth_user(p_id uuid, p_username text, p_password text, p_active boolean)
returns void language plpgsql security definer set search_path = public, extensions, auth as $$
begin
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change, banned_until)
  values ('00000000-0000-0000-0000-000000000000', p_id, 'authenticated', 'authenticated', public.bb_email(p_username),
    extensions.crypt(p_password, extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now(), '', '', '', '',
    case when p_active then null else '2999-01-01'::timestamptz end)
  on conflict (id) do update set
    email = excluded.email,
    encrypted_password = excluded.encrypted_password,
    banned_until = excluded.banned_until,
    updated_at = now();

  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), p_id, p_id::text,
    jsonb_build_object('sub', p_id::text, 'email', public.bb_email(p_username), 'email_verified', true),
    'email', now(), now(), now())
  on conflict (provider_id, provider) do update set identity_data = excluded.identity_data, updated_at = now();
end $$;

-- Personne ne doit pouvoir appeler cette fonction depuis le site.
revoke execute on function public.bb_upsert_auth_user(uuid, text, text, boolean) from public, anon, authenticated;

-- Les nouveaux élèves n'auront plus de mot de passe en clair.
alter table public.users alter column password drop not null;

-- ── Fonctions réservées à l'administrateur (appelées par l'espace admin) ──

create or replace function public.admin_create_student(p_first text, p_last text, p_username text, p_password text, p_prof uuid default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid := gen_random_uuid();
begin
  if not public.is_admin() then raise exception 'Accès réservé à l''administrateur'; end if;
  if coalesce(trim(p_username), '') = '' or coalesce(trim(p_first), '') = '' then raise exception 'Prénom et identifiant obligatoires'; end if;
  if length(coalesce(p_password, '')) < 6 then raise exception 'Le mot de passe doit faire au moins 6 caractères'; end if;
  if exists (select 1 from public.users where lower(trim(username)) = lower(trim(p_username))) then raise exception 'Cet identifiant existe déjà'; end if;
  insert into public.users (id, first_name, last_name, username, role, active, prof_id)
  values (v_id, trim(p_first), nullif(trim(p_last), ''), trim(p_username), 'student', true, p_prof);
  perform public.bb_upsert_auth_user(v_id, p_username, p_password, true);
  return v_id;
end $$;

create or replace function public.admin_set_password(p_id uuid, p_password text)
returns void language plpgsql security definer set search_path = public, extensions, auth as $$
begin
  if not public.is_admin() then raise exception 'Accès réservé à l''administrateur'; end if;
  if length(coalesce(p_password, '')) < 6 then raise exception 'Le mot de passe doit faire au moins 6 caractères'; end if;
  update auth.users set encrypted_password = extensions.crypt(p_password, extensions.gen_salt('bf')), updated_at = now() where id = p_id;
end $$;

create or replace function public.admin_set_active(p_id uuid, p_active boolean)
returns void language plpgsql security definer set search_path = public, auth as $$
begin
  if not public.is_admin() then raise exception 'Accès réservé à l''administrateur'; end if;
  update public.users set active = p_active where id = p_id;
  update auth.users set banned_until = case when p_active then null else '2999-01-01'::timestamptz end, updated_at = now() where id = p_id;
end $$;

create or replace function public.admin_delete_user(p_id uuid)
returns void language plpgsql security definer set search_path = public, auth as $$
begin
  if not public.is_admin() then raise exception 'Accès réservé à l''administrateur'; end if;
  if p_id = auth.uid() then raise exception 'Tu ne peux pas supprimer ton propre compte'; end if;
  delete from public.users where id = p_id;
  delete from auth.users where id = p_id;
end $$;

revoke execute on function public.admin_create_student(text, text, text, text, uuid) from public, anon;
revoke execute on function public.admin_set_password(uuid, text) from public, anon;
revoke execute on function public.admin_set_active(uuid, boolean) from public, anon;
revoke execute on function public.admin_delete_user(uuid) from public, anon;
grant execute on function public.admin_create_student(text, text, text, text, uuid) to authenticated;
grant execute on function public.admin_set_password(uuid, text) to authenticated;
grant execute on function public.admin_set_active(uuid, boolean) to authenticated;
grant execute on function public.admin_delete_user(uuid) to authenticated;

-- ── Transfert des comptes existants (mêmes identifiants, mêmes mots de passe) ──
select public.bb_upsert_auth_user(u.id, u.username, u.password, coalesce(u.active, true) or u.role = 'admin')
from public.users u
where coalesce(u.password, '') <> '' and coalesce(trim(u.username), '') <> '';

-- Contrôle : nombre de comptes transférés
select count(*) as comptes_auth,
       (select count(*) from public.users) as utilisateurs
from auth.users where email like '%@eleves.brevet-booster.invalid';
