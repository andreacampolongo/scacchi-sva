-- Two scoresheets per game: the copy kept by White and the one kept by Black.
-- Admin-only, like the photos: players never see them. How the PGN is obtained from them
-- (by hand, or automatically later) is still to be decided.
alter table public.scoresheets
  add column lato text not null default 'bianco' check (lato in ('bianco', 'nero'));
alter table public.scoresheets add constraint scoresheets_game_lato unique (game_id, lato);
