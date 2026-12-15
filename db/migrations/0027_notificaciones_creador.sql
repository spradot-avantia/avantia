-- 0027_notificaciones_creador.sql
-- Resumen diario por correo y avisos push al creador (ADR 049, Propuesta). Idempotente.
--  1) notificaciones_envios: un resumen por academia, tipo y día (el cron puede correr dos veces).
--     Lo escribe solo el servidor (service_role); el creador puede leer los de su academia.
--  2) push_suscripciones: dispositivos del creador que aceptaron avisos push. Cada usuario
--     gestiona las suyas (RLS: su academia y su auth.uid()); el cron las lee con service_role.
-- Aislamiento por tenant: tenant_id, RLS e índice compuesto que empieza por tenant_id.

create table if not exists notificaciones_envios (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  tipo text not null check (tipo in ('resumen_diario')),
  -- Día local de la academia (America/Santiago en el piloto).
  fecha date not null,
  correos integer not null default 0 check (correos >= 0),
  push integer not null default 0 check (push >= 0),
  created_at timestamptz not null default now(),
  unique (tenant_id, tipo, fecha)
);

alter table notificaciones_envios enable row level security;

drop policy if exists notificaciones_envios_select_por_tenant on notificaciones_envios;
create policy notificaciones_envios_select_por_tenant on notificaciones_envios
  for select using (tenant_id = auth_tenant_id());

revoke all on notificaciones_envios from anon, authenticated;
grant select on notificaciones_envios to authenticated;
grant select, insert, update, delete on notificaciones_envios to service_role;

create table if not exists push_suscripciones (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique check (char_length(endpoint) between 10 and 1000 and endpoint like 'https://%'),
  p256dh text not null check (char_length(p256dh) between 10 and 200),
  auth text not null check (char_length(auth) between 10 and 100),
  created_at timestamptz not null default now()
);
create index if not exists push_suscripciones_tenant_user_idx on push_suscripciones (tenant_id, user_id);

alter table push_suscripciones enable row level security;

drop policy if exists push_suscripciones_select_propias on push_suscripciones;
create policy push_suscripciones_select_propias on push_suscripciones
  for select using (tenant_id = auth_tenant_id() and user_id = auth.uid());
drop policy if exists push_suscripciones_insert_propias on push_suscripciones;
create policy push_suscripciones_insert_propias on push_suscripciones
  for insert with check (tenant_id = auth_tenant_id() and user_id = auth.uid());
drop policy if exists push_suscripciones_delete_propias on push_suscripciones;
create policy push_suscripciones_delete_propias on push_suscripciones
  for delete using (tenant_id = auth_tenant_id() and user_id = auth.uid());

revoke all on push_suscripciones from anon, authenticated;
grant select, insert, delete on push_suscripciones to authenticated;
grant select, insert, update, delete on push_suscripciones to service_role;
