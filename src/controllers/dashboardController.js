import { supabase } from '../config/supabase.js';

export async function obterIndicadoresGerais(req, res) {
  try {
    const usuarioId = req.usuario?.id;
    const tipoUsuario = req.usuario?.tipo;

    // Executa as contagens gerais em paralelo no Supabase
    const [
      { count: totalStartups, error: errSt },
      { count: totalInvestidores, error: errInv },
      { count: totalInteresses, error: errInt },
      { count: totalMatches, error: errMat },
      { count: totalEventos, error: errEv },
      { count: totalMensagens, error: errMsg }
    ] = await Promise.all([
      supabase.from('startups').select('*', { count: 'exact', head: true }),
      supabase.from('investidores').select('*', { count: 'exact', head: true }),
      supabase.from('interesses').select('*', { count: 'exact', head: true }),
      supabase.from('matches').select('*', { count: 'exact', head: true }),
      supabase.from('eventos').select('*', { count: 'exact', head: true }),
      supabase.from('mensagens').select('*', { count: 'exact', head: true })
    ]);

    if (errSt || errInv || errInt || errMat || errEv || errMsg) {
      const erro = errSt || errInv || errInt || errMat || errEv || errMsg;
      throw erro;
    }

    // Métricas personalizadas caso o usuário esteja autenticado
    let meudashboard = null;
    if (usuarioId) {
      let meusMatchesCount = 0;

      if (tipoUsuario === 'startup') {
        const { data: st } = await supabase
          .from('startups')
          .select('id')
          .eq('usuario_id', usuarioId)
          .maybeSingle();

        if (st) {
          const { count } = await supabase
            .from('matches')
            .select('*', { count: 'exact', head: true })
            .eq('startup_id', st.id);

          meusMatchesCount = count || 0;
        }
      } else if (tipoUsuario === 'investidor') {
        const { data: inv } = await supabase
          .from('investidores')
          .select('id')
          .eq('usuario_id', usuarioId)
          .maybeSingle();

        if (inv) {
          const { count } = await supabase
            .from('matches')
            .select('*', { count: 'exact', head: true })
            .eq('investidor_id', inv.id);

          meusMatchesCount = count || 0;
        }
      }

      meudashboard = {
        usuario_id: usuarioId,
        tipo: tipoUsuario,
        meus_matches: meusMatchesCount
      };
    }

    return res.status(200).json({
      plataforma: {
        total_startups: totalStartups || 0,
        total_investidores: totalInvestidores || 0,
        total_interesses: totalInteresses || 0,
        total_matches: totalMatches || 0,
        total_eventos: totalEventos || 0,
        total_mensagens: totalMensagens || 0
      },
      meu_resumo: meudashboard
    });
  } catch (err) {
    return res.status(500).json({ mensagem: 'Erro ao carregar dashboard', erro: err.message });
  }
}