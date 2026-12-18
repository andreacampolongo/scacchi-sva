-- Self sign-up with approval: anyone can register with email and name; the account stays
-- "in_attesa" (pending) until an admin approves it and assigns roles and tags.
alter table public.profiles
  add column stato text not null default 'in_attesa' check (stato in ('in_attesa', 'attivo', 'rifiutato')),
  add column stato_at timestamptz,
  add column stato_da uuid references public.profiles on delete set null;

-- everyone already in the club (invited before this change) is approved
update public.profiles set stato = 'attivo', stato_at = now();

create function public.is_active() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and stato = 'attivo')
$$;

-- Roles, course tags and instructor links count only for approved accounts.
create or replace function public.has_role(r public.app_role) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_active() and exists (select 1 from public.user_roles where user_id = auth.uid() and role = r)
$$;

create or replace function public.is_member_of(g uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_active() and exists (select 1 from public.group_members where user_id = auth.uid() and group_id = g)
$$;

create or replace function public.teaches(g uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_active() and exists (select 1 from public.group_instructors where user_id = auth.uid() and group_id = g)
$$;

create or replace function public.teaches_user(u uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_active() and exists (
    select 1 from public.group_members m
    join public.group_instructors i on i.group_id = m.group_id
    where m.user_id = u and i.user_id = auth.uid()
  )
$$;

-- Admins approve or reject (users can't change their own state: only nome/cognome are updatable).
create function public.set_user_status(u uuid, nuovo text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'Solo gli admin possono approvare le iscrizioni.' using errcode = 'insufficient_privilege';
  end if;
  if nuovo not in ('in_attesa', 'attivo', 'rifiutato') then
    raise exception 'Stato non valido.' using errcode = 'check_violation';
  end if;
  update public.profiles set stato = nuovo, stato_at = now(), stato_da = auth.uid() where id = u;
  -- a rejected account keeps no permissions
  if nuovo = 'rifiutato' then
    delete from public.user_roles where user_id = u;
    delete from public.group_members where user_id = u;
    delete from public.group_instructors where user_id = u;
  end if;
end $$;
revoke execute on function public.set_user_status(uuid, text) from public, anon;
grant execute on function public.set_user_status(uuid, text) to authenticated;
