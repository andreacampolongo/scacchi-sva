-- 1) Tournament check-in, modelled on the club's "CHECK IN" sheet: each registered player is
--    ATTESA (waiting), PRESENTE or ASSENTE, with who changed it and when.
--    Check-in opens on the tournament's first day (or at checkin_da) and closes when the
--    first round is paired, when the tournament ends, or when an admin closes it.
create type public.presenza as enum ('attesa', 'presente', 'assente');

alter table public.tournaments
  add column checkin_da timestamptz,                          -- null = from 00:00 of data_inizio (Rome)
  add column checkin_chiuso boolean not null default false;

alter table public.tournament_players
  add column presenza public.presenza not null default 'attesa',
  add column presenza_at timestamptz,
  add column presenza_da text,                                -- name of who set it ("Modificato da")
  add column stato_iscrizione text;                           -- registration status from Vesus, e.g. CONFIRMED

create function public.checkin_open(t uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.tournaments x
    where x.id = t and not x.checkin_chiuso and x.stato in ('pubblicato', 'in_corso')
      and now() >= coalesce(x.checkin_da, x.data_inizio::timestamp at time zone 'Europe/Rome')
      and not exists (
        select 1 from public.games g
        join public.rounds r on r.id = g.round_id
        join public.tournament_sections s on s.id = r.section_id
        where s.tournament_id = x.id)
  )
$$;

-- Players check themselves in (only while open); admins can set anyone, any time.
create function public.set_presenza(p uuid, nuova public.presenza) returns void
language plpgsql security definer set search_path = '' as $$
declare
  tp public.tournament_players;
  chi text;
begin
  select * into tp from public.tournament_players where id = p;
  if tp.id is null then raise exception 'Giocatore non trovato.'; end if;
  if not public.is_admin() then
    if tp.user_id is distinct from auth.uid() or not public.is_active() then
      raise exception 'Puoi fare il check-in solo per te stesso.' using errcode = 'insufficient_privilege';
    end if;
    if not public.checkin_open(tp.tournament_id) then
      raise exception 'Il check-in non è aperto.' using errcode = 'insufficient_privilege';
    end if;
  end if;
  select trim(nome || ' ' || cognome) into chi from public.profiles where id = auth.uid();
  update public.tournament_players
    set presenza = nuova, presenza_at = case when nuova = 'attesa' then null else now() end,
        presenza_da = case when nuova = 'attesa' then null else chi end
    where id = p;
end $$;
revoke execute on function public.set_presenza(uuid, public.presenza) from public, anon;
grant execute on function public.set_presenza(uuid, public.presenza) to authenticated;

-- 2) "Database" section: a searchable archive of PGN games, for associati and admins,
--    to prepare against an opponent. Admins import .pgn files.
create table public.pgn_games (
  id uuid primary key default gen_random_uuid(),
  bianco text not null,
  nero text not null,
  risultato text,
  data text,                 -- PGN date, may be partial ("2025.??.??")
  evento text,
  sito text,
  turno text,
  eco text,
  elo_bianco int,
  elo_nero int,
  pgn text not null,
  fonte text,                -- file name it came from
  created_at timestamptz not null default now(),
  created_by uuid references public.profiles on delete set null
);
create index on public.pgn_games (lower(bianco) text_pattern_ops);
create index on public.pgn_games (lower(nero) text_pattern_ops);

alter table public.pgn_games enable row level security;
create policy pgn_select on public.pgn_games for select to authenticated
  using (public.is_admin() or public.has_role('associato'));
create policy pgn_admin on public.pgn_games for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- live check-in desk: admins see players confirming from their phones
alter publication supabase_realtime add table public.tournament_players;
