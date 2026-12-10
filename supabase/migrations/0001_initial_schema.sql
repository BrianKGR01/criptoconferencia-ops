-- ============================================================================
-- Cripto Conferencia 2026 — Ops & Voluntarios
-- Migración 0001: Esquema inicial completo (17 tablas) + RLS estricto + Realtime
-- Fuente de verdad: docs/01-spec-funcional.md & docs/03-spec-tecnica.md
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Configuración Global (Singleton)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.app_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  event_name TEXT NOT NULL DEFAULT 'Cripto Conferencia 2026',
  edition_label TEXT NOT NULL DEFAULT '7ª Edición',
  event_date DATE NOT NULL DEFAULT '2026-12-12',
  suggestions_enabled BOOLEAN NOT NULL DEFAULT true,
  captains_can_reassign BOOLEAN NOT NULL DEFAULT false,
  contact_kevin_label TEXT NOT NULL DEFAULT 'Kevin (Líder Voluntarios)',
  contact_kevin_phone TEXT NOT NULL DEFAULT '',
  contact_robson_label TEXT NOT NULL DEFAULT 'Robson (Co-Líder Voluntarios)',
  contact_robson_phone TEXT NOT NULL DEFAULT '',
  security_note TEXT NOT NULL DEFAULT '2 Guardias en sede · Los voluntarios nunca confrontan; escalan de inmediato.',
  restaurant_name TEXT NOT NULL DEFAULT 'Restaurante Aliado (Afuera, cerca de Fexpocruz)',
  restaurant_maps_url TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.app_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 2. Zonas / Células Operativas (Z1–Z8)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.zones (
  id TEXT PRIMARY KEY CHECK (id ~ '^Z[1-8]$'),
  name TEXT NOT NULL,
  short_name TEXT NOT NULL,
  color_hex TEXT NOT NULL,
  location TEXT NOT NULL,
  staff_target TEXT NOT NULL,
  shift_note TEXT NOT NULL,
  access_rule TEXT NOT NULL,
  golden_rule TEXT NOT NULL,
  bullets JSONB NOT NULL DEFAULT '[]'::jsonb,
  sort_order INTEGER NOT NULL DEFAULT 0
);

-- ----------------------------------------------------------------------------
-- 3. Lista Blanca de Correos Autorizados (solo Admin / Servidor)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.whitelist_entries (
  email TEXT PRIMARY KEY CHECK (email = lower(trim(email)) AND position('@' in email) > 1),
  full_name TEXT NOT NULL DEFAULT '',
  assigned_role TEXT NOT NULL DEFAULT 'voluntario' CHECK (assigned_role IN ('admin', 'capitan', 'voluntario', 'marketing')),
  assigned_zone_id TEXT REFERENCES public.zones(id) ON DELETE SET NULL,
  shift TEXT NOT NULL DEFAULT 'Jornada' CHECK (shift IN ('AM', 'PM', 'Jornada', 'Pico')),
  is_captain BOOLEAN NOT NULL DEFAULT false,
  is_ticketeg_trained BOOLEAN NOT NULL DEFAULT false,
  has_car BOOLEAN NOT NULL DEFAULT false,
  attends_friday BOOLEAN NOT NULL DEFAULT false,
  arrives_early BOOLEAN NOT NULL DEFAULT false,
  diet_note TEXT NOT NULL DEFAULT '',
  lunch_batch TEXT NOT NULL DEFAULT '' CHECK (lunch_batch IN ('', 'Tanda 1 (12:00)', 'Tanda 2 (12:40)', 'Tanda 3 (13:20)')),
  lunch_relief_note TEXT NOT NULL DEFAULT '',
  active BOOLEAN NOT NULL DEFAULT true,
  invited_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 4. Perfiles Operativos de Voluntarios (vinculados a auth.users)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE CHECK (email = lower(trim(email))),
  nickname TEXT UNIQUE CHECK (nickname IS NULL OR nickname ~ '^[a-zA-Z0-9_]{3,24}$'),
  full_name TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT 'voluntario' CHECK (role IN ('admin', 'capitan', 'voluntario', 'marketing')),
  zone_id TEXT REFERENCES public.zones(id) ON DELETE SET NULL,
  shift TEXT NOT NULL DEFAULT 'Jornada' CHECK (shift IN ('AM', 'PM', 'Jornada', 'Pico')),
  is_captain BOOLEAN NOT NULL DEFAULT false,
  is_ticketeg_trained BOOLEAN NOT NULL DEFAULT false,
  has_car BOOLEAN NOT NULL DEFAULT false,
  diet_note TEXT NOT NULL DEFAULT '',
  lunch_batch TEXT NOT NULL DEFAULT '' CHECK (lunch_batch IN ('', 'Tanda 1 (12:00)', 'Tanda 2 (12:40)', 'Tanda 3 (13:20)')),
  lunch_relief_note TEXT NOT NULL DEFAULT '',
  presence_status TEXT NOT NULL DEFAULT 'sin_llegar'
    CHECK (presence_status IN ('sin_llegar', 'en_puesto', 'en_movimiento', 'en_almuerzo', 'fuera_otro')),
  presence_reason TEXT NOT NULL DEFAULT '',
  checked_in_at TIMESTAMPTZ,
  left_venue_at TIMESTAMPTZ,
  returned_venue_at TIMESTAMPTZ,
  onboarding_completed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT presence_reason_required_for_fuera_otro
    CHECK (presence_status <> 'fuera_otro' OR length(trim(presence_reason)) >= 3)
);

CREATE INDEX IF NOT EXISTS idx_profiles_zone_id ON public.profiles(zone_id);
CREATE INDEX IF NOT EXISTS idx_profiles_presence ON public.profiles(presence_status);

-- ----------------------------------------------------------------------------
-- 5. PINs de 6 Dígitos (SERVER-ONLY: cero acceso RLS desde cliente)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_pins (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  pin_hash TEXT NOT NULL,
  pin_salt TEXT NOT NULL,
  reset_required BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 6. Control Anti-Fuerza Bruta (3 fallos / 180 s · SERVER-ONLY)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.auth_rate_limits (
  rate_key TEXT PRIMARY KEY,
  failed_attempts INTEGER NOT NULL DEFAULT 0,
  locked_until TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 7. Alertas, Emergencias e Incidentes en Tiempo Real
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  alert_type TEXT NOT NULL CHECK (alert_type IN ('urgent_call', 'support_request', 'incident')),
  incident_category TEXT NOT NULL DEFAULT ''
    CHECK (incident_category IN ('', 'seguridad', 'tecnico', 'medico', 'logistica', 'relevo', 'agua')),
  status TEXT NOT NULL DEFAULT 'abierta' CHECK (status IN ('abierta', 'en_atencion', 'resuelta')),
  created_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_scope TEXT NOT NULL DEFAULT 'all' CHECK (target_scope IN ('all', 'zone', 'user')),
  target_zone_id TEXT REFERENCES public.zones(id) ON DELETE SET NULL,
  target_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  location_zone_id TEXT REFERENCES public.zones(id) ON DELETE SET NULL,
  location_text TEXT NOT NULL DEFAULT '',
  needed_count INTEGER NOT NULL DEFAULT 1 CHECK (needed_count >= 1 AND needed_count <= 30),
  message TEXT NOT NULL CHECK (length(trim(message)) >= 2),
  resolved_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  resolved_at TIMESTAMPTZ,
  resolution_note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_alerts_status_created ON public.alerts(status, created_at DESC);

-- ----------------------------------------------------------------------------
-- 8. Respuestas Multi-Voluntario a Alertas ("Ya voy" / "En sitio")
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.alert_responses (
  alert_id UUID NOT NULL REFERENCES public.alerts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  response_status TEXT NOT NULL DEFAULT 'en_camino' CHECK (response_status IN ('en_camino', 'en_sitio')),
  responded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  arrived_at TIMESTAMPTZ,
  PRIMARY KEY (alert_id, user_id)
);

-- ----------------------------------------------------------------------------
-- 9. Reasignaciones y Rotaciones en Vivo
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.reassignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  from_zone_id TEXT REFERENCES public.zones(id) ON DELETE SET NULL,
  to_zone_id TEXT NOT NULL REFERENCES public.zones(id) ON DELETE CASCADE,
  from_shift TEXT NOT NULL DEFAULT '',
  to_shift TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  reassigned_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  confirmed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_reassignments_user ON public.reassignments(user_id, created_at DESC);

-- ----------------------------------------------------------------------------
-- 10 y 11. Plantillas de Tareas por Célula y Tiqueo de Avance
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.task_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  zone_id TEXT NOT NULL REFERENCES public.zones(id) ON DELETE CASCADE,
  phase TEXT NOT NULL CHECK (phase IN ('pre_evento', 'apertura', 'evento', 'cierre')),
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.task_completions (
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  task_template_id UUID NOT NULL REFERENCES public.task_templates(id) ON DELETE CASCADE,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, task_template_id)
);

-- ----------------------------------------------------------------------------
-- 12. Cronogramas (Staff, Escenario Principal, Sala de Talleres)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.schedule_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  track TEXT NOT NULL CHECK (track IN ('staff', 'main_stage', 'workshops')),
  event_day DATE NOT NULL DEFAULT '2026-12-12',
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  title TEXT NOT NULL,
  speaker TEXT NOT NULL DEFAULT '',
  org TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT '',
  is_sponsor_priority BOOLEAN NOT NULL DEFAULT false,
  notes TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_schedule_track_day ON public.schedule_items(track, event_day, start_time);

-- ----------------------------------------------------------------------------
-- 13 y 14. Dinámicas de Marketing y Buzón de Sugerencias
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.dynamics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  badge TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL,
  props JSONB NOT NULL DEFAULT '[]'::jsonb,
  sort_order INTEGER NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS public.dynamic_suggestions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (length(trim(title)) >= 3),
  description TEXT NOT NULL CHECK (length(trim(description)) >= 5),
  status TEXT NOT NULL DEFAULT 'nueva' CHECK (status IN ('nueva', 'aprobada', 'descartada')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 15. Directorio de Bolsillo (Sponsors, Speakers, Influencers, Comunidades)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.directory_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category TEXT NOT NULL CHECK (category IN ('sponsor', 'speaker', 'influencer', 'community', 'logistics')),
  name TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  zone_id TEXT REFERENCES public.zones(id) ON DELETE SET NULL,
  stand_code TEXT NOT NULL DEFAULT '',
  summary TEXT NOT NULL DEFAULT '',
  highlight TEXT NOT NULL DEFAULT '',
  social_handle TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0
);

-- ----------------------------------------------------------------------------
-- 16. Suscripciones Web Push (VAPID)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.push_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  endpoint TEXT NOT NULL UNIQUE,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  user_agent TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 17. Auditoría Ligera
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL DEFAULT '',
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- Funciones auxiliares SECURITY DEFINER (evitan recursión en políticas RLS)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.current_user_zone()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT zone_id FROM public.profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.is_suggestions_enabled()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT coalesce((SELECT suggestions_enabled FROM public.app_settings WHERE id = 1), false);
$$;

CREATE OR REPLACE FUNCTION public.can_captain_reassign(p_zone TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    CROSS JOIN public.app_settings s
    WHERE p.id = auth.uid()
      AND p.role = 'capitan'
      AND p.zone_id = p_zone
      AND s.id = 1
      AND s.captains_can_reassign = true
  );
$$;

-- Trigger: impide que un usuario no-admin modifique su propio rol, célula o turno directamente
CREATE OR REPLACE FUNCTION public.guard_profile_self_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
    IF NEW.role IS DISTINCT FROM OLD.role
       OR NEW.zone_id IS DISTINCT FROM OLD.zone_id
       OR NEW.shift IS DISTINCT FROM OLD.shift
       OR NEW.is_captain IS DISTINCT FROM OLD.is_captain
       OR NEW.lunch_batch IS DISTINCT FROM OLD.lunch_batch
       OR NEW.email IS DISTINCT FROM OLD.email THEN
      RAISE EXCEPTION 'Solo un administrador puede modificar rol, célula, turno o tanda de almuerzo.';
    END IF;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_profile_self_update ON public.profiles;
CREATE TRIGGER trg_guard_profile_self_update
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_profile_self_update();

-- Trigger: al registrarse la primera respuesta "Ya voy", pasa la alerta de 'abierta' a 'en_atencion' (NUNCA la cierra)
CREATE OR REPLACE FUNCTION public.promote_alert_on_response()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.alerts
     SET status = 'en_atencion'
   WHERE id = NEW.alert_id
     AND status = 'abierta';
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_promote_alert_on_response ON public.alert_responses;
CREATE TRIGGER trg_promote_alert_on_response
  AFTER INSERT ON public.alert_responses
  FOR EACH ROW
  EXECUTE FUNCTION public.promote_alert_on_response();

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) — Obligatorio en las 17 tablas
-- ============================================================================
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.whitelist_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_pins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.auth_rate_limits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.alert_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reassignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_completions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schedule_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dynamics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dynamic_suggestions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.directory_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- app_settings
DROP POLICY IF EXISTS "app_settings_select_auth" ON public.app_settings;
CREATE POLICY "app_settings_select_auth" ON public.app_settings FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "app_settings_admin_update" ON public.app_settings;
CREATE POLICY "app_settings_admin_update" ON public.app_settings FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- zones
DROP POLICY IF EXISTS "zones_select_auth" ON public.zones;
CREATE POLICY "zones_select_auth" ON public.zones FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "zones_admin_all" ON public.zones;
CREATE POLICY "zones_admin_all" ON public.zones FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- whitelist_entries (solo Admin)
DROP POLICY IF EXISTS "whitelist_admin_all" ON public.whitelist_entries;
CREATE POLICY "whitelist_admin_all" ON public.whitelist_entries FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- profiles
DROP POLICY IF EXISTS "profiles_select_auth" ON public.profiles;
CREATE POLICY "profiles_select_auth" ON public.profiles FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "profiles_update_self_or_admin" ON public.profiles;
CREATE POLICY "profiles_update_self_or_admin" ON public.profiles FOR UPDATE TO authenticated
  USING (id = auth.uid() OR public.is_admin())
  WITH CHECK (id = auth.uid() OR public.is_admin());

-- user_pins & auth_rate_limits: SIN políticas para authenticated/anon (acceso exclusivo Service Role)

-- alerts
DROP POLICY IF EXISTS "alerts_select_auth" ON public.alerts;
CREATE POLICY "alerts_select_auth" ON public.alerts FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "alerts_insert_by_type" ON public.alerts;
CREATE POLICY "alerts_insert_by_type" ON public.alerts FOR INSERT TO authenticated
  WITH CHECK (
    created_by = auth.uid()
    AND (alert_type <> 'urgent_call' OR public.current_user_role() IN ('admin', 'capitan'))
  );
DROP POLICY IF EXISTS "alerts_update_creator_or_admin" ON public.alerts;
CREATE POLICY "alerts_update_creator_or_admin" ON public.alerts FOR UPDATE TO authenticated
  USING (created_by = auth.uid() OR public.is_admin())
  WITH CHECK (created_by = auth.uid() OR public.is_admin());

-- alert_responses
DROP POLICY IF EXISTS "alert_responses_select_auth" ON public.alert_responses;
CREATE POLICY "alert_responses_select_auth" ON public.alert_responses FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "alert_responses_insert_self" ON public.alert_responses;
CREATE POLICY "alert_responses_insert_self" ON public.alert_responses FOR INSERT TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND EXISTS (SELECT 1 FROM public.alerts a WHERE a.id = alert_id AND a.status <> 'resuelta')
  );
DROP POLICY IF EXISTS "alert_responses_update_self" ON public.alert_responses;
CREATE POLICY "alert_responses_update_self" ON public.alert_responses FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- reassignments
DROP POLICY IF EXISTS "reassignments_select_scope" ON public.reassignments;
CREATE POLICY "reassignments_select_scope" ON public.reassignments FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_admin() OR from_zone_id = public.current_user_zone() OR to_zone_id = public.current_user_zone());
DROP POLICY IF EXISTS "reassignments_insert_admin_or_captain" ON public.reassignments;
CREATE POLICY "reassignments_insert_admin_or_captain" ON public.reassignments FOR INSERT TO authenticated
  WITH CHECK (
    reassigned_by = auth.uid()
    AND (public.is_admin() OR public.can_captain_reassign(from_zone_id))
  );
DROP POLICY IF EXISTS "reassignments_confirm_self" ON public.reassignments;
CREATE POLICY "reassignments_confirm_self" ON public.reassignments FOR UPDATE TO authenticated
  USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (user_id = auth.uid() OR public.is_admin());

-- task_templates & task_completions
DROP POLICY IF EXISTS "task_templates_select_auth" ON public.task_templates;
CREATE POLICY "task_templates_select_auth" ON public.task_templates FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "task_templates_admin_all" ON public.task_templates;
CREATE POLICY "task_templates_admin_all" ON public.task_templates FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "task_completions_select_auth" ON public.task_completions;
CREATE POLICY "task_completions_select_auth" ON public.task_completions FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "task_completions_write_self_or_admin" ON public.task_completions;
CREATE POLICY "task_completions_write_self_or_admin" ON public.task_completions FOR ALL TO authenticated
  USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (user_id = auth.uid() OR public.is_admin());

-- schedule_items
DROP POLICY IF EXISTS "schedule_items_select_auth" ON public.schedule_items;
CREATE POLICY "schedule_items_select_auth" ON public.schedule_items FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "schedule_items_admin_all" ON public.schedule_items;
CREATE POLICY "schedule_items_admin_all" ON public.schedule_items FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- dynamics & dynamic_suggestions
DROP POLICY IF EXISTS "dynamics_select_auth" ON public.dynamics;
CREATE POLICY "dynamics_select_auth" ON public.dynamics FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "dynamics_admin_all" ON public.dynamics;
CREATE POLICY "dynamics_admin_all" ON public.dynamics FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "dynamic_suggestions_select_auth" ON public.dynamic_suggestions;
CREATE POLICY "dynamic_suggestions_select_auth" ON public.dynamic_suggestions FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "dynamic_suggestions_insert_when_enabled" ON public.dynamic_suggestions;
CREATE POLICY "dynamic_suggestions_insert_when_enabled" ON public.dynamic_suggestions FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND public.is_suggestions_enabled());
DROP POLICY IF EXISTS "dynamic_suggestions_admin_all" ON public.dynamic_suggestions;
CREATE POLICY "dynamic_suggestions_admin_all" ON public.dynamic_suggestions FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- directory_entries
DROP POLICY IF EXISTS "directory_entries_select_auth" ON public.directory_entries;
CREATE POLICY "directory_entries_select_auth" ON public.directory_entries FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "directory_entries_admin_all" ON public.directory_entries;
CREATE POLICY "directory_entries_admin_all" ON public.directory_entries FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- push_subscriptions
DROP POLICY IF EXISTS "push_subscriptions_self_all" ON public.push_subscriptions;
CREATE POLICY "push_subscriptions_self_all" ON public.push_subscriptions FOR ALL TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- audit_logs
DROP POLICY IF EXISTS "audit_logs_admin_select" ON public.audit_logs;
CREATE POLICY "audit_logs_admin_select" ON public.audit_logs FOR SELECT TO authenticated USING (public.is_admin());

-- ============================================================================
-- Publicación Supabase Realtime
-- ============================================================================
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['alerts', 'alert_responses', 'reassignments', 'profiles', 'task_completions', 'app_settings']
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = tbl
    ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', tbl);
    END IF;
  END LOOP;
END $$;
