create table gifts(
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid(),
  slug text not null unique default replace(gen_random_uuid()::text,'-',''),
  config jsonb not null check (length(config::text) < 100000),
  pass_hash text, published boolean not null default false, expires_at timestamptz);
alter table gifts enable row level security;
create policy own on gifts to authenticated using (owner = auth.uid()) with check (owner = auth.uid());
create table attempts(key text primary key, fails int not null default 1, until timestamptz not null default now());
alter table attempts enable row level security;
create function claim(k text, free int) returns boolean language plpgsql as $$
begin
  insert into attempts as a(key) values(k) on conflict(key) do update set
    fails = case when a.until < now() - interval '1 day' then 1 else a.fails + 1 end,
    until = now() + case when a.fails >= free then make_interval(secs => power(2, least(a.fails - free + 1, 12))) else interval '0' end
    where a.until <= now();
  return found;
end $$;
revoke execute on function claim from public;
grant execute on function claim to service_role;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
  values('photos','photos',false,2000000,array['image/webp','image/jpeg']);
create policy own_photos on storage.objects to authenticated
  using (bucket_id='photos' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id='photos' and (storage.foldername(name))[1] = auth.uid()::text);
