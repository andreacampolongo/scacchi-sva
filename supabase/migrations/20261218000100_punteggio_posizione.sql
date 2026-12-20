-- Scoring system per tournament (e.g. 3-1-0 in some blitz events) and the official
-- final position computed by the pairing program (tie-breaks), imported from the TRF.
alter table public.tournaments
  add column punti_vittoria numeric(3,1) not null default 1 check (punti_vittoria >= 0),
  add column punti_patta numeric(3,1) not null default 0.5 check (punti_patta >= 0),
  add column punti_bye numeric(3,1) not null default 1 check (punti_bye >= 0);

alter table public.tournament_players
  add column posizione int check (posizione > 0);
