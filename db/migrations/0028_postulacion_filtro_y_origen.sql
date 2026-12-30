-- 0028_postulacion_filtro_y_origen.sql
-- Formulario de postulación con filtro y origen del experimento de prospección Q1 2027
-- (documento «Mejoras Landing y formulario», 2026-12-21). NO aplicada a ninguna base remota:
-- se pega en el SQL Editor de Supabase (primero dev, después producción). Idempotente.
--
--  - dedicacion, tiene_alumnos, publicar_en, horas_semana: respuestas de selección única.
--  - origen: código del enlace (?c=A-M2); 'directo' si no vino ninguno.
--  - califica: lo calcula el servidor (alumnos o contenido + publicar en 30 días o menos + 2 horas o más).
--  - "¿Qué enseñas y a quién?" va en descripcion y el LinkedIn o sitio web en url (columnas que ya existen).
-- Las postulaciones antiguas quedan con estas columnas en null y origen 'directo'.

alter table postulaciones add column if not exists dedicacion text;
alter table postulaciones add column if not exists tiene_alumnos text;
alter table postulaciones add column if not exists publicar_en text;
alter table postulaciones add column if not exists horas_semana text;
alter table postulaciones add column if not exists origen text not null default 'directo';
alter table postulaciones add column if not exists califica boolean;

alter table postulaciones drop constraint if exists postulaciones_dedicacion_check;
alter table postulaciones add constraint postulaciones_dedicacion_check
  check (dedicacion is null or dedicacion in ('vende_online', 'clases_presenciales', 'consultor_coach', 'otro'));
alter table postulaciones drop constraint if exists postulaciones_tiene_alumnos_check;
alter table postulaciones add constraint postulaciones_tiene_alumnos_check
  check (tiene_alumnos is null or tiene_alumnos in ('tiene_alumnos', 'tiene_contenido', 'idea'));
alter table postulaciones drop constraint if exists postulaciones_publicar_en_check;
alter table postulaciones add constraint postulaciones_publicar_en_check
  check (publicar_en is null or publicar_en in ('2_semanas', '30_dias', '2_3_meses', 'no_se'));
alter table postulaciones drop constraint if exists postulaciones_horas_semana_check;
alter table postulaciones add constraint postulaciones_horas_semana_check
  check (horas_semana is null or horas_semana in ('menos_2', '2_4', '5_mas'));
alter table postulaciones drop constraint if exists postulaciones_origen_check;
alter table postulaciones add constraint postulaciones_origen_check
  check (origen ~ '^[A-Za-z0-9-]{1,12}$' or origen = 'directo');

-- Para contar postulaciones por celda del experimento (A-M2, B-M3…).
create index if not exists postulaciones_origen_created_idx on postulaciones (origen, created_at desc);
