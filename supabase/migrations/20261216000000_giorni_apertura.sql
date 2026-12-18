-- Club opening days. ISO weekdays (1 = Monday ... 7 = Sunday); the club is open on Friday and Saturday.
alter table public.settings
  add column giorni_apertura smallint[] not null default '{5,6}'
  check (giorni_apertura <@ '{1,2,3,4,5,6,7}'::smallint[] and cardinality(giorni_apertura) between 1 and 7);

create function public.is_open_day(d date) returns boolean
language sql stable security definer set search_path = public as $$
  select extract(isodow from d)::smallint = any (giorni_apertura) from public.settings where id = 1
$$;

-- Presences only on opening days, for everyone (admins change the days in the settings).
create function public.check_open_day() returns trigger
language plpgsql set search_path = public as $$
begin
  if not public.is_open_day(new.giorno) then
    raise exception 'Il circolo è chiuso in questo giorno.' using errcode = 'check_violation';
  end if;
  return new;
end $$;

create trigger attendances_open_day before insert or update of giorno on public.attendances
  for each row execute function public.check_open_day();
