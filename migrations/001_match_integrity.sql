DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.interesses
    GROUP BY startup_id, investidor_id, origem
    HAVING COUNT(*) > 1
  ) THEN
    RAISE EXCEPTION 'Duplicate interests exist; resolve them before applying migration 001.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.matches
    GROUP BY startup_id, investidor_id
    HAVING COUNT(*) > 1
  ) THEN
    RAISE EXCEPTION 'Duplicate matches exist; resolve them before applying migration 001.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.evento_participantes
    GROUP BY evento_id, usuario_id
    HAVING COUNT(*) > 1
  ) THEN
    RAISE EXCEPTION 'Duplicate event registrations exist; resolve them before applying migration 001.';
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS interesses_startup_investidor_origem_uidx
  ON public.interesses (startup_id, investidor_id, origem);

CREATE UNIQUE INDEX IF NOT EXISTS matches_startup_investidor_uidx
  ON public.matches (startup_id, investidor_id);

CREATE UNIQUE INDEX IF NOT EXISTS evento_participantes_evento_usuario_uidx
  ON public.evento_participantes (evento_id, usuario_id);
