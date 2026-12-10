-- Pegar completo en Supabase > SQL Editor > Run (una sola vez).

create table public.administradores (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.administradores enable row level security;
create policy "ver mi permiso" on public.administradores
  for select to authenticated using (user_id = auth.uid());

create table public.sitio (
  id int primary key check (id = 1),
  contenido jsonb not null
);
alter table public.sitio enable row level security;

create policy "lectura publica" on public.sitio for select using (true);
create policy "admin crea" on public.sitio for insert to authenticated
  with check (exists (select 1 from public.administradores a where a.user_id = auth.uid()));
create policy "admin edita" on public.sitio for update to authenticated
  using (exists (select 1 from public.administradores a where a.user_id = auth.uid()))
  with check (exists (select 1 from public.administradores a where a.user_id = auth.uid()));

grant select on public.sitio to anon, authenticated;
grant insert, update on public.sitio to authenticated;
grant select on public.administradores to authenticated;

-- Fotos: cualquiera las ve por su enlace; solo un administrador las sube.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', true, 5242880, array['image/webp','image/png','image/jpeg']);

create policy "admin sube fotos" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and exists (select 1 from public.administradores a where a.user_id = auth.uid()));

-- DESPUÉS de crear el usuario en Authentication > Users, ejecutar con su correo:
-- insert into public.administradores select id from auth.users where email = 'correo@ejemplo.com';
