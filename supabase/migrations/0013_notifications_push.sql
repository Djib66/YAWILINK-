-- 0013 : notifications sur le téléphone, même application fermée (Web Push)
-- À exécuter une fois, après 0012. Ne supprime aucune donnée.
-- La clé privée d'envoi (VAPID) ne s'écrit jamais dans le dépôt : elle se donne dans la conversation.

-- ============ 1. Téléphones / navigateurs abonnés ============
create table if not exists public.abonnements_push (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique check (char_length(endpoint) <= 1000),
  p256dh text not null check (char_length(p256dh) <= 200),
  auth text not null check (char_length(auth) <= 100),
  appareil text check (char_length(appareil) <= 120),
  created_at timestamptz not null default now()
);
create index if not exists abonnements_push_user_idx on public.abonnements_push (user_id);
alter table public.abonnements_push enable row level security;
drop policy if exists "mes abonnements" on public.abonnements_push;
create policy "mes abonnements" on public.abonnements_push for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Enregistrer ce téléphone pour le membre connecté (un téléphone partagé passe au dernier connecté)
create or replace function public.enregistrer_abonnement_push(p_endpoint text, p_p256dh text, p_auth text, p_appareil text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Non connecté'; end if;
  if p_endpoint !~ '^https://' then raise exception 'Abonnement invalide'; end if;
  insert into abonnements_push (user_id, endpoint, p256dh, auth, appareil)
  values (auth.uid(), left(p_endpoint, 1000), left(p_p256dh, 200), left(p_auth, 100), left(p_appareil, 120))
  on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh,
    auth = excluded.auth, appareil = excluded.appareil, created_at = now();
end $$;
revoke execute on function public.enregistrer_abonnement_push from public, anon;
grant execute on function public.enregistrer_abonnement_push to authenticated;

-- ============ 2. Réglages d'envoi (lus seulement par la fonction d'envoi) ============
create table if not exists public.config_push (
  id smallint primary key default 1 check (id = 1),
  url_fonction text,          -- https://<projet>.supabase.co/functions/v1/envoyer-push
  sujet text not null default 'mailto:contact@yawilink.com',
  cle_publique text,
  cle_privee text
);
alter table public.config_push enable row level security; -- aucune règle : invisible pour les membres
insert into public.config_push (id) values (1) on conflict (id) do nothing;

-- ============ 3. Chaque notification n'est envoyée qu'une fois ============
alter table public.notifications add column if not exists push_le timestamptz;

create or replace function public.prendre_notification_push(p_id bigint)
returns setof public.notifications language sql security definer set search_path = public as $$
  update notifications set push_le = now()
  where id = p_id and push_le is null and created_at > now() - interval '15 minutes'
  returning *;
$$;
revoke execute on function public.prendre_notification_push from public, anon, authenticated;
grant execute on function public.prendre_notification_push to service_role;

-- ============ 4. Nouvelle notification : on prévient la fonction d'envoi ============
create extension if not exists pg_net with schema extensions;

create or replace function public.pousser_notification()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_url text;
begin
  if not exists (select 1 from abonnements_push where user_id = new.user_id) then return new; end if;
  select url_fonction into v_url from config_push where id = 1;
  if v_url is null or to_regproc('net.http_post') is null then return new; end if;
  begin
    execute 'select net.http_post(url := $1, body := $2, headers := $3)'
      using v_url, jsonb_build_object('id', new.id), '{"Content-Type": "application/json"}'::jsonb;
  exception when others then null; -- un souci d'envoi ne bloque jamais la notification dans l'application
  end;
  return new;
end $$;
drop trigger if exists trg_pousser_notification on public.notifications;
create trigger trg_pousser_notification after insert on public.notifications
for each row execute function public.pousser_notification();
