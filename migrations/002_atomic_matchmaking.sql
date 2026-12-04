DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_indexes
    WHERE schemaname = 'public'
      AND indexname = 'interesses_startup_investidor_origem_uidx'
  ) OR NOT EXISTS (
    SELECT 1
    FROM pg_indexes
    WHERE schemaname = 'public'
      AND indexname = 'matches_startup_investidor_uidx'
  ) THEN
    RAISE EXCEPTION 'Apply migrations/001_match_integrity.sql before migration 002.';
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.registrar_interesse_atomico(
  p_startup_id uuid,
  p_investidor_id uuid,
  p_origem text,
  p_acao text,
  p_score numeric
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_interesse_id uuid;
  v_interesse_inverso_id uuid;
  v_match_id uuid;
  v_conversa_id uuid;
BEGIN
  IF p_startup_id IS NULL OR p_investidor_id IS NULL THEN
    RAISE EXCEPTION 'startup_id e investidor_id são obrigatórios.';
  END IF;
  IF p_origem NOT IN ('startup', 'investidor') THEN
    RAISE EXCEPTION 'origem inválida.';
  END IF;
  IF p_acao NOT IN ('curtiu', 'passou') THEN
    RAISE EXCEPTION 'ação inválida.';
  END IF;

  PERFORM pg_advisory_xact_lock(
    hashtextextended(p_startup_id::text || ':' || p_investidor_id::text, 0)
  );

  SELECT id
  INTO v_match_id
  FROM public.matches
  WHERE startup_id = p_startup_id
    AND investidor_id = p_investidor_id
    AND status = 'ativo'
  LIMIT 1;

  IF v_match_id IS NOT NULL THEN
    INSERT INTO public.conversas (match_id, status)
    VALUES (v_match_id, 'ativa')
    ON CONFLICT (match_id)
    DO UPDATE SET status = 'ativa'
    RETURNING id INTO v_conversa_id;

    RETURN jsonb_build_object(
      'match', true,
      'match_id', v_match_id,
      'conversation_id', v_conversa_id
    );
  END IF;

  INSERT INTO public.interesses (startup_id, investidor_id, origem, status)
  VALUES (
    p_startup_id,
    p_investidor_id,
    p_origem,
    CASE WHEN p_acao = 'passou' THEN 'recusado' ELSE 'pendente' END
  )
  ON CONFLICT (startup_id, investidor_id, origem)
  DO UPDATE SET status = EXCLUDED.status
  RETURNING id INTO v_interesse_id;

  IF p_acao = 'passou' THEN
    RETURN jsonb_build_object(
      'match', false,
      'interest_id', v_interesse_id
    );
  END IF;

  SELECT id
  INTO v_interesse_inverso_id
  FROM public.interesses
  WHERE startup_id = p_startup_id
    AND investidor_id = p_investidor_id
    AND origem = CASE WHEN p_origem = 'startup' THEN 'investidor' ELSE 'startup' END
    AND status IN ('pendente', 'aceito')
  FOR UPDATE;

  IF v_interesse_inverso_id IS NULL THEN
    RETURN jsonb_build_object(
      'match', false,
      'interest_id', v_interesse_id
    );
  END IF;

  UPDATE public.interesses
  SET status = 'aceito'
  WHERE id IN (v_interesse_id, v_interesse_inverso_id);

  INSERT INTO public.matches (
    startup_id,
    investidor_id,
    score_compatibilidade,
    status
  )
  VALUES (p_startup_id, p_investidor_id, p_score, 'ativo')
  ON CONFLICT (startup_id, investidor_id)
  DO UPDATE SET
    score_compatibilidade = EXCLUDED.score_compatibilidade,
    status = 'ativo'
  RETURNING id INTO v_match_id;

  INSERT INTO public.conversas (match_id, status)
  VALUES (v_match_id, 'ativa')
  ON CONFLICT (match_id)
  DO UPDATE SET status = 'ativa'
  RETURNING id INTO v_conversa_id;

  RETURN jsonb_build_object(
    'match', true,
    'match_id', v_match_id,
    'conversation_id', v_conversa_id
  );
END;
$$;

REVOKE ALL ON FUNCTION public.registrar_interesse_atomico(uuid, uuid, text, text, numeric) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.registrar_interesse_atomico(uuid, uuid, text, text, numeric) TO service_role;
