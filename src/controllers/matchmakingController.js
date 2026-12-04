import { supabase } from '../config/supabase.js';

// Função auxiliar para calcular o Score de Compatibilidade (0 a 100%)
function calcularScore(startup, investidor) {
  let pontos = 0;

  // 1. Compatibilidade de Segmento (Peso 40%)
  const segmentosStartup = (startup.startup_segmentos || [])
    .map((s) => s.segmentos?.id || s.segmento_id)
    .filter(Boolean);

  const segmentosInvestidor = (investidor.investidor_segmentos || [])
    .map((i) => i.segmentos?.id || i.segmento_id)
    .filter(Boolean);

  const temSegmentoEmComum = segmentosStartup.some((segId) =>
    segmentosInvestidor.includes(segId)
  );

  if (temSegmentoEmComum) {
    pontos += 40;
  } else if (segmentosInvestidor.length === 0) {
    pontos += 20; // Pontuação parcial se o investidor for generalista
  }

  // 2. Compatibilidade de Ticket (Peso 30%)
  const valor = startup.investimento_pretendido;
  const min = investidor.faixa_minima;
  const max = investidor.faixa_maxima;

  if (valor && min && max) {
    if (valor >= min && valor <= max) {
      pontos += 30;
    } else if (valor >= min * 0.7 && valor <= max * 1.3) {
      pontos += 15; // Próximo da faixa
    }
  } else {
    pontos += 15; // Neutro se não informado
  }

  // 3. Estágio (Peso 15%)
  if (startup.estagio && investidor.tese_investimento) {
    if (investidor.tese_investimento.toLowerCase().includes(startup.estagio.toLowerCase())) {
      pontos += 15;
    } else {
      pontos += 8;
    }
  } else {
    pontos += 10;
  }

  // 4. Localização (Peso 15%)
  if (startup.cidade && investidor.cidade) {
    if (startup.cidade.toLowerCase() === investidor.cidade.toLowerCase()) {
      pontos += 15;
    } else if (startup.uf && investidor.uf && startup.uf.toLowerCase() === investidor.uf.toLowerCase()) {
      pontos += 10;
    } else {
      pontos += 5;
    }
  } else {
    pontos += 10;
  }

  return Math.min(100, Math.max(0, pontos));
}

// GET /api/matchmaking/recomendacoes
export async function obterRecomendacoes(req, res) {
  try {
    const usuarioId = req.usuario.id;
    const tipoUsuario = req.usuario.tipo;

    if (tipoUsuario === 'investidor') {
      // Busca dados do investidor logado
      const { data: investidor } = await supabase
        .from('investidores')
        .select('*, investidor_segmentos(segmentos(id, nome))')
        .eq('usuario_id', usuarioId)
        .single();

      if (!investidor) {
        return res.status(404).json({ mensagem: 'Perfil de investidor não encontrado.' });
      }

      // Busca startups
      const { data: startups } = await supabase
        .from('startups')
        .select('*, usuarios(nome), startup_segmentos(segmentos(id, nome))');

      const recomendacoes = (startups || []).map((st) => {
        const score = calcularScore(st, investidor);
        return {
          id: st.id,
          nome_fantasia: st.nome_fantasia,
          estagio: st.estagio,
          investimento_pretendido: st.investimento_pretendido,
          cidade: st.cidade,
          uf: st.uf,
          descricao: st.descricao,
          score_compatibilidade: score
        };
      }).sort((a, b) => b.score_compatibilidade - a.score_compatibilidade);

      return res.status(200).json(recomendacoes);
    } else {
      // Busca dados da startup logada
      const { data: startup } = await supabase
        .from('startups')
        .select('*, startup_segmentos(segmentos(id, nome))')
        .eq('usuario_id', usuarioId)
        .single();

      if (!startup) {
        return res.status(404).json({ mensagem: 'Perfil de startup não encontrado.' });
      }

      // Busca investidores públicos
      const { data: investidores } = await supabase
        .from('investidores')
        .select('*, usuarios(nome), investidor_segmentos(segmentos(id, nome))')
        .neq('perfil_publico', false);

      const recomendacoes = (investidores || []).map((inv) => {
        const score = calcularScore(startup, inv);
        return {
          id: inv.id,
          nome: inv.usuarios?.nome || 'Investidor',
          tipo_investidor: inv.tipo_investidor,
          faixa_minima: inv.faixa_minima,
          faixa_maxima: inv.faixa_maxima,
          cidade: inv.cidade,
          uf: inv.uf,
          tese_investimento: inv.tese_investimento,
          score_compatibilidade: score
        };
      }).sort((a, b) => b.score_compatibilidade - a.score_compatibilidade);

      return res.status(200).json(recomendacoes);
    }
  } catch (err) {
    console.error('Erro ao gerar recomendações:', err);
    return res.status(500).json({ mensagem: 'Erro ao gerar recomendações.' });
  }
}

// POST /api/matchmaking/interesse
export async function registrarInteresse(req, res) {
  try {
    const usuarioId = req.usuario.id;
    const { startup_id, investidor_id, acao = 'curtiu' } = req.body;

    if (
      typeof startup_id !== 'string' ||
      typeof investidor_id !== 'string' ||
      !startup_id ||
      !investidor_id
    ) {
      return res.status(400).json({ mensagem: 'startup_id e investidor_id são obrigatórios.' });
    }
    if (!['curtiu', 'passou'].includes(acao)) {
      return res.status(400).json({ mensagem: 'Ação inválida. Use "curtiu" ou "passou".' });
    }

    const origem = req.usuario.tipo;
    if (!['startup', 'investidor'].includes(origem)) {
      return res.status(403).json({ mensagem: 'Este tipo de conta não pode participar do matchmaking.' });
    }

    const tabelaPropria = origem === 'startup' ? 'startups' : 'investidores';
    const idProprio = origem === 'startup' ? startup_id : investidor_id;
    const tabelaAlvo = origem === 'startup' ? 'investidores' : 'startups';
    const idAlvo = origem === 'startup' ? investidor_id : startup_id;
    const { data: perfilProprio, error: erroPerfilProprio } = await supabase
      .from(tabelaPropria)
      .select('id')
      .eq('usuario_id', usuarioId)
      .maybeSingle();

    if (erroPerfilProprio) throw erroPerfilProprio;
    if (!perfilProprio || perfilProprio.id !== idProprio) {
      return res.status(403).json({ mensagem: 'Você só pode registrar interesse em seu próprio perfil.' });
    }

    const alvoQuery = supabase
      .from(tabelaAlvo)
      .select(origem === 'startup' ? 'id, perfil_publico' : 'id')
      .eq('id', idAlvo);
    const { data: perfilAlvo, error: erroPerfilAlvo } = await alvoQuery.maybeSingle();
    if (erroPerfilAlvo) throw erroPerfilAlvo;
    if (!perfilAlvo || (origem === 'startup' && perfilAlvo.perfil_publico === false)) {
      return res.status(404).json({ mensagem: 'Perfil alvo não encontrado.' });
    }

    const [
      { data: startup, error: erroStartup },
      { data: investidor, error: erroInvestidor }
    ] = await Promise.all([
      supabase.from('startups').select('*, startup_segmentos(segmento_id)').eq('id', startup_id).maybeSingle(),
      supabase.from('investidores').select('*, investidor_segmentos(segmento_id)').eq('id', investidor_id).maybeSingle()
    ]);
    if (erroStartup) throw erroStartup;
    if (erroInvestidor) throw erroInvestidor;
    if (!startup || !investidor) {
      return res.status(404).json({ mensagem: 'Perfil alvo não encontrado.' });
    }

    const scoreFinal = calcularScore(startup, investidor);
    const { data: matchResult, error: erroMatch } = await supabase.rpc('registrar_interesse_atomico', {
      p_startup_id: startup_id,
      p_investidor_id: investidor_id,
      p_origem: origem,
      p_acao: acao,
      p_score: scoreFinal
    });

    if (erroMatch) {
      if (['PGRST202', '42883', '42P10'].includes(erroMatch.code)) {
        console.error('Função de matchmaking não configurada; aplique as migrations 001 e 002.', erroMatch);
        return res.status(503).json({
          mensagem: 'O matchmaking ainda não foi configurado no banco. Aplique as migrations 001_match_integrity.sql e 002_atomic_matchmaking.sql.'
        });
      }
      throw erroMatch;
    }
    if (!matchResult || typeof matchResult.match !== 'boolean') {
      throw new Error('A função de matchmaking retornou uma resposta inválida.');
    }

    return res.status(201).json({
      mensagem: matchResult.match ? '🎉 Parabéns! Deu Match!' : 'Interesse registrado com sucesso.',
      match: matchResult.match,
      detalhes: matchResult
    });
  } catch (err) {
    console.error('Erro ao registrar interesse:', err);
    return res.status(500).json({ mensagem: 'Erro ao registrar interesse.' });
  }
}

// GET /api/matchmaking/matches
export async function obterMatches(req, res) {
  try {
    const tipo = req.usuario.tipo;
    const tabelaPerfil = tipo === 'startup' ? 'startups' : 'investidores';
    const colunaMatch = tipo === 'startup' ? 'startup_id' : 'investidor_id';
    if (!['startup', 'investidor'].includes(tipo)) {
      return res.status(403).json({ mensagem: 'Este tipo de conta não possui matches.' });
    }

    const { data: perfil, error: erroPerfil } = await supabase
      .from(tabelaPerfil)
      .select('id')
      .eq('usuario_id', req.usuario.id)
      .maybeSingle();
    if (erroPerfil) throw erroPerfil;
    if (!perfil) return res.status(200).json([]);

    const { data, error } = await supabase
      .from('matches')
      .select(`
        id,
        score_compatibilidade,
        criado_em,
        startups (
          id,
          usuario_id,
          nome_fantasia,
          estagio,
          cidade,
          uf
        ),
        investidores (
          id,
          usuario_id,
          tipo_investidor,
          usuarios (
            nome
          )
        )
      `)
      .eq('status', 'ativo')
      .eq(colunaMatch, perfil.id);

    if (error) throw error;

    return res.status(200).json(data || []);
  } catch (err) {
    console.error('Erro ao listar matches:', err);
    return res.status(500).json({ mensagem: 'Erro ao listar matches.' });
  }
}