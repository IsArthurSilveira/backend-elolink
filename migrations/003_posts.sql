CREATE TABLE IF NOT EXISTS public.posts (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  usuario_id uuid NOT NULL REFERENCES public.usuarios(id) ON DELETE CASCADE,
  titulo varchar(150),
  conteudo text NOT NULL CHECK (char_length(btrim(conteudo)) BETWEEN 1 AND 5000),
  imagem_url text CHECK (imagem_url IS NULL OR char_length(imagem_url) <= 2048),
  criado_em timestamp without time zone NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em timestamp without time zone NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS posts_criado_em_idx
  ON public.posts (criado_em DESC);

CREATE INDEX IF NOT EXISTS posts_usuario_criado_em_idx
  ON public.posts (usuario_id, criado_em DESC);
