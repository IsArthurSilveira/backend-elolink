import { supabase } from '../config/supabase.js';

export async function buscarGeral(req, res) {
  try {
    const { q = '' } = req.query;
    const termo = q.trim();

    let queryStartups = supabase
      .from('startups')
      .select(`
        id,
        usuario_id,
        nome_fantasia,
        descricao,
        estagio,
        investimento_pretendido,
        cidade,
        uf,
        startup_segmentos (
          principal,
          segmentos (
            id,
            nome
          )
        )
      `);

    if (termo) {
      queryStartups = queryStartups.or(
        `nome_fantasia.ilike.%${termo}%,descricao.ilike.%${termo}%,estagio.ilike.%${termo}%,cidade.ilike.%${termo}%`
      );
    }

    const { data: startupsData, error: erroStartups } = await queryStartups.limit(20);

    if (erroStartups) throw erroStartups;

    const { data: investidoresData, error: erroInvestidores } = await supabase
      .from('investidores')
      .select(`
        id,
        usuario_id,
        tipo_investidor,
        tese_investimento,
        faixa_minima,
        faixa_maxima,
        cidade,
        uf,
        perfil_publico,
        usuarios (
          id,
          nome
        )
      `)
      .neq('perfil_publico', false)
      .limit(50);

    if (erroInvestidores) throw erroInvestidores;

    const termoLower = termo.toLowerCase();

    const investidoresFiltrados = (investidoresData || []).filter((inv) => {
      if (!termoLower) return true;
      return (
        inv.usuarios?.nome?.toLowerCase().includes(termoLower) ||
        inv.tese_investimento?.toLowerCase().includes(termoLower) ||
        inv.tipo_investidor?.toLowerCase().includes(termoLower) ||
        inv.cidade?.toLowerCase().includes(termoLower)
      );
    }).slice(0, 20);

    return res.status(200).json({
      termo,
      startups: (startupsData || []).map((s) => ({
        ...s,
        name: s.nome_fantasia,
        setor: s.startup_segmentos?.at(0)?.segmentos?.nome || null
      })),
      investidores: investidoresFiltrados.map((inv) => ({
        ...inv,
        name: inv.usuarios?.nome || 'Investidor',
        fundo: inv.tipo_investidor || inv.tese_investimento
      }))
    });

  } catch (err) {
    return res.status(500).json({ mensagem: 'Erro ao realizar busca', erro: err.message });
  }
}