-- =====================================================================
-- S.V.A. app: initial schema (phase 0 + tournament tables for phase 1/2)
-- Every permission is enforced here with Row Level Security.
-- =====================================================================

create type public.app_role as enum ('admin', 'associato', 'torneo', 'istruttore');
create type public.tournament_status as enum ('bozza', 'pubblicato', 'in_corso', 'concluso');
create type public.round_status as enum ('bozza', 'pubblicato', 'concluso');

-- ---------------------------------------------------------------- users
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  email text,
  nome text not null default '',
  cognome text not null default '',
  is_minore boolean not null default false,
  email_tutore text,
  id_fide text,
  consenso_privacy_at timestamptz,
  consenso_versione text,
  created_at timestamptz not null default now()
);

create table public.user_roles (
  user_id uuid not null references public.profiles on delete cascade,
  role public.app_role not null,
  primary key (user_id, role)
);

create table public.course_groups (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  nome text not null,
  link_materiali text,
  attivo boolean not null default true
);

-- tag `corso:<slug>`: the user studies in this group
create table public.group_members (
  user_id uuid not null references public.profiles on delete cascade,
  group_id uuid not null references public.course_groups on delete cascade,
  primary key (user_id, group_id)
);

-- instructor role, linked to the group(s) they follow
create table public.group_instructors (
  user_id uuid not null references public.profiles on delete cascade,
  group_id uuid not null references public.course_groups on delete cascade,
  primary key (user_id, group_id)
);

create table public.group_posts (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.course_groups on delete cascade,
  author_id uuid references public.profiles on delete set null,
  testo text not null check (length(testo) between 1 and 2000),
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------- attendance
create table public.time_slots (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  ora_inizio time,
  ora_fine time,
  ordine int not null default 0,
  attivo boolean not null default true
);

create table public.attendances (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  giorno date not null,
  slot_id uuid references public.time_slots on delete cascade,
  nota text check (length(nota) <= 200),
  created_at timestamptz not null default now(),
  unique nulls not distinct (user_id, giorno, slot_id)
);
create index on public.attendances (giorno);

create table public.settings (
  id int primary key default 1 check (id = 1),
  nome_club text not null default 'A.S.D. Scacchi Valle dell''Aniene',
  logo_url text,
  colore_primario text not null default '#1e3a5f',
  colore_secondario text not null default '#f5c542'
);
insert into public.settings default values;

-- ---------------------------------------------------------- tournaments
create table public.tournaments (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  luogo text,
  data_inizio date not null,
  data_fine date,
  cadenza text,               -- time control, e.g. "90'+30''"
  num_turni int check (num_turni between 1 and 30),
  stato public.tournament_status not null default 'bozza',
  pubblico boolean not null default false,
  iscrizione_aperta boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.tournament_sections (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments on delete cascade,
  nome text not null,
  ordine int not null default 0
);

create table public.tournament_players (
  id uuid primary key default gen_random_uuid(),
  tournament_id uuid not null references public.tournaments on delete cascade,
  section_id uuid references public.tournament_sections on delete set null,
  user_id uuid references public.profiles on delete set null,   -- null for players without an account
  nome text not null,                                            -- "Cognome Nome" as on the pairing list
  elo int,
  id_fide text,
  numero_partenza int,
  unique (tournament_id, user_id)
);
create index on public.tournament_players (user_id);

create table public.rounds (
  id uuid primary key default gen_random_uuid(),
  section_id uuid not null references public.tournament_sections on delete cascade,
  numero int not null,
  inizio timestamptz,
  stato public.round_status not null default 'bozza',
  unique (section_id, numero)
);

create table public.games (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references public.rounds on delete cascade,
  scacchiera int not null,
  bianco_id uuid references public.tournament_players on delete set null,
  nero_id uuid references public.tournament_players on delete set null,   -- null = bye
  risultato text not null default '*' check (risultato in ('*', '1-0', '0-1', '1/2-1/2', '+/-', '-/+', '-/-')),
  pgn text,
  pgn_status text not null default 'assente' check (pgn_status in ('assente', 'bozza', 'verificato')),
  updated_at timestamptz not null default now(),
  unique (round_id, scacchiera)
);

-- scoresheet photos: admin-only (club decision: players don't upload nor see them)
create table public.scoresheets (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.games on delete cascade,
  storage_path text not null,
  uploaded_by uuid references public.profiles on delete set null,
  trascrizione jsonb,
  stato text not null default 'caricato' check (stato in ('caricato', 'trascritto', 'verificato', 'errore')),
  created_at timestamptz not null default now()
);

-- ============================================================ helpers
-- SECURITY DEFINER so policies can read role tables without recursion.
create function public.has_role(r public.app_role) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.user_roles where user_id = auth.uid() and role = r)
$$;

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select public.has_role('admin')
$$;

create function public.is_member_of(g uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.group_members where user_id = auth.uid() and group_id = g)
$$;

create function public.teaches(g uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.group_instructors where user_id = auth.uid() and group_id = g)
$$;

-- true if the current user is an instructor of any group `u` belongs to
create function public.teaches_user(u uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.group_members m
    join public.group_instructors i on i.group_id = m.group_id
    where m.user_id = u and i.user_id = auth.uid()
  )
$$;

-- Tornei rule: admins see all; associato/torneo see published public tournaments
-- plus the non-draft ones they are registered in.
create function public.can_view_tournament(t uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_admin() or exists (
    select 1 from public.tournaments x
    where x.id = t and x.stato <> 'bozza'
      and (public.has_role('associato') or public.has_role('torneo'))
      and (x.pubblico or exists (
        select 1 from public.tournament_players p where p.tournament_id = x.id and p.user_id = auth.uid()))
  )
$$;

create function public.can_view_round(r uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.rounds rd join public.tournament_sections s on s.id = rd.section_id
    where rd.id = r and public.can_view_tournament(s.tournament_id)
      and (rd.stato <> 'bozza' or public.is_admin())
  )
$$;

-- consent is set through this function so users can't edit other profile fields freely
create function public.accept_privacy(versione text) returns void
language sql security definer set search_path = '' as $$
  update public.profiles set consenso_privacy_at = now(), consenso_versione = versione where id = auth.uid()
$$;

-- profile row for every new auth user (invite or sign-up)
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, nome, cognome)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'nome', ''), coalesce(new.raw_user_meta_data->>'cognome', ''));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- ============================================================ RLS
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.course_groups enable row level security;
alter table public.group_members enable row level security;
alter table public.group_instructors enable row level security;
alter table public.group_posts enable row level security;
alter table public.time_slots enable row level security;
alter table public.attendances enable row level security;
alter table public.settings enable row level security;
alter table public.tournaments enable row level security;
alter table public.tournament_sections enable row level security;
alter table public.tournament_players enable row level security;
alter table public.rounds enable row level security;
alter table public.games enable row level security;
alter table public.scoresheets enable row level security;

-- profiles: own row, admins, instructors of the user's groups
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin() or public.teaches_user(id));
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
create policy profiles_admin on public.profiles for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
-- users may only change their name; consent goes through accept_privacy()
revoke update on public.profiles from authenticated;
grant update (nome, cognome) on public.profiles to authenticated;

-- roles & tags: readable by the owner, writable only by admins
create policy roles_select on public.user_roles for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
create policy roles_admin on public.user_roles for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy groups_select on public.course_groups for select to authenticated
  using (public.is_admin() or public.is_member_of(id) or public.teaches(id));
create policy groups_admin on public.course_groups for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy groups_instructor_update on public.course_groups for update to authenticated
  using (public.teaches(id)) with check (public.teaches(id));

create policy members_select on public.group_members for select to authenticated
  using (user_id = auth.uid() or public.is_admin() or public.teaches(group_id));
create policy members_admin on public.group_members for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy instructors_select on public.group_instructors for select to authenticated
  using (user_id = auth.uid() or public.is_admin() or public.is_member_of(group_id));
create policy instructors_admin on public.group_instructors for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy posts_select on public.group_posts for select to authenticated
  using (public.is_admin() or public.is_member_of(group_id) or public.teaches(group_id));
create policy posts_insert on public.group_posts for insert to authenticated
  with check (author_id = auth.uid() and (public.teaches(group_id) or public.is_admin()));
create policy posts_delete on public.group_posts for delete to authenticated
  using (author_id = auth.uid() or public.is_admin());

create policy slots_select on public.time_slots for select to authenticated using (true);
create policy slots_admin on public.time_slots for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy att_select on public.attendances for select to authenticated
  using (user_id = auth.uid() or public.is_admin() or public.teaches_user(user_id));
create policy att_insert on public.attendances for insert to authenticated
  with check ((user_id = auth.uid() and (public.has_role('associato') or public.has_role('istruttore'))) or public.is_admin());
create policy att_update on public.attendances for update to authenticated
  using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid() or public.is_admin());
create policy att_delete on public.attendances for delete to authenticated
  using (user_id = auth.uid() or public.is_admin());

create policy settings_select on public.settings for select to anon, authenticated using (true);
create policy settings_admin on public.settings for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy t_select on public.tournaments for select to authenticated using (public.can_view_tournament(id));
create policy t_admin on public.tournaments for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy ts_select on public.tournament_sections for select to authenticated using (public.can_view_tournament(tournament_id));
create policy ts_admin on public.tournament_sections for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy tp_select on public.tournament_players for select to authenticated using (public.can_view_tournament(tournament_id));
create policy tp_admin on public.tournament_players for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy r_select on public.rounds for select to authenticated using (public.can_view_round(id));
create policy r_admin on public.rounds for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy g_select on public.games for select to authenticated using (public.can_view_round(round_id));
create policy g_admin on public.games for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy sc_admin on public.scoresheets for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ============================================================ storage
insert into storage.buckets (id, name, public) values ('formulari', 'formulari', false)
  on conflict (id) do nothing;

create policy formulari_admin on storage.objects for all to authenticated
  using (bucket_id = 'formulari' and public.is_admin())
  with check (bucket_id = 'formulari' and public.is_admin());

-- live view of the current round
alter publication supabase_realtime add table public.games;
