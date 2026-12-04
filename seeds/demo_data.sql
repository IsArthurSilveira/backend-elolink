-- Dados ficticios para desenvolvimento/testes. Execute apenas em banco local
-- ou ambiente descartavel; os quatro usuarios compartilham a senha abaixo.
-- Senha de demonstracao: EloLinkDemo2026!
BEGIN;

INSERT INTO public.usuarios (id, nome, email, senha_hash, tipo, status)
VALUES
  ('10000000-0000-4000-8000-000000000001', 'Ana Costa', 'ana.costa@example.com', '$2b$10$ARFrYBOW8D2XN6/ASv/04.aoY8R1g5ILL4AFjJf5e/sXtI4Luz1g2', 'startup', 'ativo'),
  ('10000000-0000-4000-8000-000000000002', 'Bruno Lima', 'bruno.lima@example.com', '$2b$10$ARFrYBOW8D2XN6/ASv/04.aoY8R1g5ILL4AFjJf5e/sXtI4Luz1g2', 'startup', 'ativo'),
  ('10000000-0000-4000-8000-000000000003', 'Marina Alves', 'marina.alves@example.com', '$2b$10$ARFrYBOW8D2XN6/ASv/04.aoY8R1g5ILL4AFjJf5e/sXtI4Luz1g2', 'investidor', 'ativo'),
  ('10000000-0000-4000-8000-000000000004', 'Caio Mendes', 'caio.mendes@example.com', '$2b$10$ARFrYBOW8D2XN6/ASv/04.aoY8R1g5ILL4AFjJf5e/sXtI4Luz1g2', 'investidor', 'ativo')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.startups (
  id, usuario_id, nome_fantasia, descricao, estagio,
  investimento_pretendido, cidade, uf
)
VALUES
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001',
   'NuvemFiscal', 'Automatizamos a gestao financeira de pequenos negocios.', 'Seed',
   250000, 'Recife', 'PE'),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000002',
   'VerdeRota', 'Tecnologia para tornar a logistica urbana mais sustentavel.', 'Pre-Semente',
   180000, 'Curitiba', 'PR')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.investidores (
  id, usuario_id, tipo_investidor, tese_investimento, faixa_minima,
  faixa_maxima, cidade, uf, perfil_publico
)
VALUES
  ('30000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000003',
   'anjo', 'Apoiamos startups Seed de SaaS B2B.', 100000, 400000, 'Recife', 'PE', true),
  ('30000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000004',
   'micro-VC', 'Interesse em Pre-Semente e ClimateTech.', 100000, 300000, 'Curitiba', 'PR', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.segmentos (id, nome)
VALUES
  ('40000000-0000-4000-8000-000000000001', 'SaaS B2B'),
  ('40000000-0000-4000-8000-000000000002', 'ClimateTech'),
  ('40000000-0000-4000-8000-000000000003', 'Fintech')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.startup_segmentos (startup_id, segmento_id, principal)
SELECT v.startup_id, v.segmento_id, true
FROM (VALUES
  ('20000000-0000-4000-8000-000000000001'::uuid, '40000000-0000-4000-8000-000000000001'::uuid),
  ('20000000-0000-4000-8000-000000000002'::uuid, '40000000-0000-4000-8000-000000000002'::uuid)
) AS v(startup_id, segmento_id)
WHERE NOT EXISTS (
  SELECT 1
  FROM public.startup_segmentos ss
  WHERE ss.startup_id = v.startup_id AND ss.segmento_id = v.segmento_id
);

INSERT INTO public.investidor_segmentos (investidor_id, segmento_id, prioridade)
SELECT v.investidor_id, v.segmento_id, 1
FROM (VALUES
  ('30000000-0000-4000-8000-000000000001'::uuid, '40000000-0000-4000-8000-000000000001'::uuid),
  ('30000000-0000-4000-8000-000000000002'::uuid, '40000000-0000-4000-8000-000000000002'::uuid)
) AS v(investidor_id, segmento_id)
WHERE NOT EXISTS (
  SELECT 1
  FROM public.investidor_segmentos isg
  WHERE isg.investidor_id = v.investidor_id AND isg.segmento_id = v.segmento_id
);

INSERT INTO public.planos_negocio (
  startup_id, proposta_valor, publico_alvo, modelo_receita, canais, vantagem_competitiva
)
VALUES
  ('20000000-0000-4000-8000-000000000001', 'Financas simples e automatizadas.',
   'Pequenas e medias empresas.', 'Assinatura mensal por faixa de uso.',
   'Venda direta e parceiros contabeis.', 'Integracao rapida com sistemas financeiros.'),
  ('20000000-0000-4000-8000-000000000002', 'Entregas urbanas com menor emissao.',
   'Comercios locais e operadores logisticos.', 'Taxa por entrega e planos empresariais.',
   'Aplicativo e parcerias com comercios.', 'Otimizacao de rotas com dados em tempo real.')
ON CONFLICT (startup_id) DO NOTHING;

INSERT INTO public.consentimentos_lgpd (
  usuario_id, tipo_consentimento, versao_termo, aceito
)
SELECT v.usuario_id, 'termos_uso_e_privacidade', '1.0', true
FROM (VALUES
  ('10000000-0000-4000-8000-000000000001'::uuid),
  ('10000000-0000-4000-8000-000000000002'::uuid),
  ('10000000-0000-4000-8000-000000000003'::uuid),
  ('10000000-0000-4000-8000-000000000004'::uuid)
) AS v(usuario_id)
WHERE NOT EXISTS (
  SELECT 1
  FROM public.consentimentos_lgpd c
  WHERE c.usuario_id = v.usuario_id
    AND c.tipo_consentimento = 'termos_uso_e_privacidade'
    AND c.versao_termo = '1.0'
);

INSERT INTO public.avaliacoes_beta (
  id, usuario_id, nota_usabilidade, nota_utilidade, comentarios
)
VALUES
  ('50000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001',
   5, 4, 'Fluxo de cadastro simples e facil de entender.'),
  ('50000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000003',
   4, 5, 'As recomendacoes ajudam a encontrar perfis relevantes.')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.eventos (id, titulo, descricao, data_evento, localizacao, organizador)
VALUES
  ('60000000-0000-4000-8000-000000000001', 'Conexao Startup Recife',
   'Encontro ficticio para empreendedores e investidores locais.',
   '2027-05-20T18:00:00Z', 'Porto Digital, Recife', 'EloLink'),
  ('60000000-0000-4000-8000-000000000002', 'ClimateTech em Movimento',
   'Conversa sobre inovacao e sustentabilidade nas cidades.',
   '2027-06-10T17:00:00Z', 'Curitiba, PR', 'EloLink')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.evento_participantes (evento_id, usuario_id, status_presenca)
SELECT v.evento_id, v.usuario_id, 'confirmado'
FROM (VALUES
  ('60000000-0000-4000-8000-000000000001'::uuid, '10000000-0000-4000-8000-000000000001'::uuid),
  ('60000000-0000-4000-8000-000000000001'::uuid, '10000000-0000-4000-8000-000000000003'::uuid),
  ('60000000-0000-4000-8000-000000000002'::uuid, '10000000-0000-4000-8000-000000000002'::uuid),
  ('60000000-0000-4000-8000-000000000002'::uuid, '10000000-0000-4000-8000-000000000004'::uuid)
) AS v(evento_id, usuario_id)
WHERE NOT EXISTS (
  SELECT 1
  FROM public.evento_participantes ep
  WHERE ep.evento_id = v.evento_id AND ep.usuario_id = v.usuario_id
);

INSERT INTO public.interesses (id, startup_id, investidor_id, origem, status)
VALUES
  ('70000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001',
   '30000000-0000-4000-8000-000000000001', 'startup', 'aceito'),
  ('70000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000001',
   '30000000-0000-4000-8000-000000000001', 'investidor', 'aceito'),
  ('70000000-0000-4000-8000-000000000003', '20000000-0000-4000-8000-000000000002',
   '30000000-0000-4000-8000-000000000002', 'startup', 'pendente')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.matches (id, startup_id, investidor_id, score_compatibilidade, status)
VALUES (
  '80000000-0000-4000-8000-000000000001',
  '20000000-0000-4000-8000-000000000001',
  '30000000-0000-4000-8000-000000000001',
  100,
  'ativo'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.conversas (id, match_id, status)
VALUES (
  '90000000-0000-4000-8000-000000000001',
  '80000000-0000-4000-8000-000000000001',
  'ativa'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.mensagens (id, conversa_id, remetente_id, conteudo)
VALUES
  ('a0000000-0000-4000-8000-000000000001', '90000000-0000-4000-8000-000000000001',
   '10000000-0000-4000-8000-000000000001', 'Ola, Marina! Podemos conversar sobre a NuvemFiscal?'),
  ('a0000000-0000-4000-8000-000000000002', '90000000-0000-4000-8000-000000000001',
   '10000000-0000-4000-8000-000000000003', 'Claro! Envie uma breve apresentacao e seus proximos marcos.')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.interesses (id, startup_id, investidor_id, origem, status)
VALUES
  ('70000000-0000-4000-8000-000000000004', '20000000-0000-4000-8000-000000000001',
   '30000000-0000-4000-8000-000000000002', 'startup', 'aceito'),
  ('70000000-0000-4000-8000-000000000005', '20000000-0000-4000-8000-000000000001',
   '30000000-0000-4000-8000-000000000002', 'investidor', 'aceito'),
  ('70000000-0000-4000-8000-000000000006', '20000000-0000-4000-8000-000000000002',
   '30000000-0000-4000-8000-000000000001', 'startup', 'aceito'),
  ('70000000-0000-4000-8000-000000000007', '20000000-0000-4000-8000-000000000002',
   '30000000-0000-4000-8000-000000000001', 'investidor', 'aceito')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.matches (id, startup_id, investidor_id, score_compatibilidade, status)
VALUES
  ('80000000-0000-4000-8000-000000000002',
   '20000000-0000-4000-8000-000000000001',
   '30000000-0000-4000-8000-000000000002', 43, 'ativo'),
  ('80000000-0000-4000-8000-000000000003',
   '20000000-0000-4000-8000-000000000002',
   '30000000-0000-4000-8000-000000000001', 43, 'ativo')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.conversas (id, match_id, status)
VALUES
  ('90000000-0000-4000-8000-000000000002',
   '80000000-0000-4000-8000-000000000002', 'ativa'),
  ('90000000-0000-4000-8000-000000000003',
   '80000000-0000-4000-8000-000000000003', 'ativa')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.mensagens (id, conversa_id, remetente_id, conteudo)
VALUES
  ('a0000000-0000-4000-8000-000000000003',
   '90000000-0000-4000-8000-000000000002',
   '10000000-0000-4000-8000-000000000001',
   'Caio, gostaria de apresentar os resultados recentes da NuvemFiscal.'),
  ('a0000000-0000-4000-8000-000000000004',
   '90000000-0000-4000-8000-000000000002',
   '10000000-0000-4000-8000-000000000004',
   'Obrigado, Ana. Pode compartilhar os indicadores e o plano para o proximo trimestre?'),
  ('a0000000-0000-4000-8000-000000000005',
   '90000000-0000-4000-8000-000000000003',
   '10000000-0000-4000-8000-000000000002',
   'Marina, estamos buscando parceiros para ampliar a VerdeRota.'),
  ('a0000000-0000-4000-8000-000000000006',
   '90000000-0000-4000-8000-000000000003',
   '10000000-0000-4000-8000-000000000003',
   'Ola, Bruno. Envie mais detalhes sobre a operacao e as cidades atendidas.')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.posts (id, usuario_id, titulo, conteudo, imagem_url)
VALUES
  ('b0000000-0000-4000-8000-000000000001',
   '10000000-0000-4000-8000-000000000001',
   'Novidade na NuvemFiscal',
   'Estamos ampliando nossas integracoes para ajudar pequenos negocios a cuidar das financas.',
   NULL),
  ('b0000000-0000-4000-8000-000000000002',
   '10000000-0000-4000-8000-000000000002',
   'Logistica urbana mais verde',
   'A VerdeRota esta testando novas rotas para reduzir o tempo e as emissoes das entregas.',
   NULL),
  ('b0000000-0000-4000-8000-000000000003',
   '10000000-0000-4000-8000-000000000003',
   'Buscando startups SaaS',
   'Tenho interesse em conhecer startups Seed com solucoes B2B e modelos recorrentes.',
   NULL),
  ('b0000000-0000-4000-8000-000000000004',
   '10000000-0000-4000-8000-000000000004',
   'ClimateTech em foco',
   'Vamos conversar com empreendedores que estao construindo cidades mais sustentaveis.',
   NULL)
ON CONFLICT (id) DO NOTHING;

COMMIT;
