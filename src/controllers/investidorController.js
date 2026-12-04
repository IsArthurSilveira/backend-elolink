import { supabase } from '../config/supabase.js';

export async function obterInvestidores(req, res) {
  try {
    const { data, error } = await supabase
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
        ),
        investidor_segmentos (
          prioridade,
          segmentos (
            id,
            nome
          )
        )
      `)
      .neq('perfil_publico', false);

    if (error) throw error;

    const investidoresFormatados = (data || []).map((inv) => ({
      ...inv,
      name: inv.usuarios?.nome || 'Investidor',
      fundName: inv.tipo_investidor || 'Investidor Anjo',
      role: 'investor',
      ticketMedio: inv.faixa_minima && inv.faixa_maxima ? `R$ ${inv.faixa_minima} - R$ ${inv.faixa_maxima}` : null,
      location: inv.cidade ? `${inv.cidade}${inv.uf ? ` - ${inv.uf}` : ''}` : null
    }));

    return res.status(200).json(investidoresFormatados);
  } catch (err) {
    return res.status(500).json({ mensagem: 'Erro ao listar investidores', erro: err.message });
  }
}

export async function cadastrarInvestidor(req, res) {
  try {
    const {
      name,
      nome,
      fundName,
      tipo_investidor,
      tese_investimento,
      faixa_minima,
      faixa_maxima,
      ticketMedio,
      cidade,
      uf,
      perfil_publico = true
    } = req.body;

    const nomeFinal = nome || name;

    if (typeof nomeFinal !== 'string' || !nomeFinal.trim()) {
      return res.status(400).json({ mensagem: 'Nome é obrigatório.' });
    }

    const { data: investidor, error } = await supabase
      .from('investidores')
      .upsert([{
        usuario_id: req.usuario.id,
        tipo_investidor: tipo_investidor || fundName || 'Investidor Anjo',
        tese_investimento: tese_investimento || null,
        faixa_minima: faixa_minima || null,
        faixa_maxima: faixa_maxima || null,
        cidade: cidade || 'Recife',
        uf: uf || 'PE',
        perfil_publico
      }], { onConflict: 'usuario_id' })
      .select('*')
      .single();

    if (error) throw error;

    return res.status(201).json({
      mensagem: 'Investidor cadastrado com sucesso',
      data: {
        ...investidor,
        name: nomeFinal || 'Investidor',
        fundName: investidor.tipo_investidor,
        role: 'investor',
        ticketMedio: ticketMedio || (investidor.faixa_minima && investidor.faixa_maxima ? `R$ ${investidor.faixa_minima} - R$ ${investidor.faixa_maxima}` : 'A combinar'),
        location: `${investidor.cidade || 'Recife'} - ${investidor.uf || 'PE'}`
      }
    });
  } catch (err) {
    console.error('Erro ao atualizar perfil de investidor:', err);
    return res.status(500).json({ mensagem: 'Erro ao atualizar perfil de investidor.' });
  }
}

export async function deletarInvestidor(req, res) {
  try {
    const { id } = req.params;

    let ownershipQuery = supabase.from('investidores').select('id').eq('id', id);
    if (req.usuario.tipo !== 'admin') {
      ownershipQuery = ownershipQuery.eq('usuario_id', req.usuario.id);
    }
    const { data: ownedInvestor, error: ownershipError } = await ownershipQuery.maybeSingle();
    if (ownershipError) throw ownershipError;
    if (!ownedInvestor) {
      return res.status(404).json({ mensagem: 'Investidor não encontrado.' });
    }

    const { data, error } = await supabase
      .from('investidores')
      .delete()
      .eq('id', id)
      .select('id');

    if (error) throw error;

    if (!data || data.length === 0) {
      return res.status(404).json({ mensagem: 'Investidor não encontrado' });
    }

    return res.status(200).json({ mensagem: 'Investidor removido com sucesso' });
  } catch (err) {
    console.error('Erro ao remover investidor:', err);
    return res.status(500).json({ mensagem: 'Erro ao remover investidor.' });
  }
}