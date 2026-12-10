-- ============================================================================
-- Migración 0002: Contenido Enriquecido + Storage Fotos + Prioridad Alertas +
--                 Pin Mapa + Fingerprint para Login Directo por PIN
-- ============================================================================

-- 1. Contenido enriquecido y fotos (Supabase Storage) en tablas de catálogo
ALTER TABLE public.schedule_items
  ADD COLUMN IF NOT EXISTS details TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS image_url TEXT NOT NULL DEFAULT '';

ALTER TABLE public.zones
  ADD COLUMN IF NOT EXISTS details TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS image_url TEXT NOT NULL DEFAULT '';

ALTER TABLE public.dynamics
  ADD COLUMN IF NOT EXISTS details TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS image_url TEXT NOT NULL DEFAULT '';

ALTER TABLE public.directory_entries
  ADD COLUMN IF NOT EXISTS details TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS image_url TEXT NOT NULL DEFAULT '';

-- 2. Prioridad y coordenadas exactas en el mapa para Alertas e Incidentes
ALTER TABLE public.alerts
  ADD COLUMN IF NOT EXISTS priority TEXT NOT NULL DEFAULT 'alta'
    CHECK (priority IN ('critica', 'alta', 'media', 'baja')),
  ADD COLUMN IF NOT EXISTS map_x INTEGER,
  ADD COLUMN IF NOT EXISTS map_y INTEGER;

CREATE INDEX IF NOT EXISTS idx_alerts_priority_status
  ON public.alerts(priority, status, created_at DESC);

-- 3. Huella HMAC-SHA256 del PIN para login directo 1-paso en cualquier dispositivo
ALTER TABLE public.user_pins
  ADD COLUMN IF NOT EXISTS pin_fingerprint TEXT;

CREATE INDEX IF NOT EXISTS idx_user_pins_fingerprint
  ON public.user_pins(pin_fingerprint)
  WHERE pin_fingerprint IS NOT NULL;

-- 4. Bucket público de Supabase Storage para fotos del evento (event-media)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'event-media',
  'event-media',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO UPDATE
SET public = true,
    file_size_limit = 5242880,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

DROP POLICY IF EXISTS "event_media_public_read" ON storage.objects;
CREATE POLICY "event_media_public_read"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'event-media');
