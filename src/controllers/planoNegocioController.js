import { supabase } from '../config/supabase.js';

export async function salvarPlanoNegocio(req, res) {
  try {
    const usuarioId = req.usuario.id;
    const {
      proposta_valor,
      publico_alvo,
      modelo_receita,
      canais,
      vantagem_competitiva
    } = req.body;

    const { data: startup, error: errSt } = await supabase
      .from('startups')
      .select('id')
      .eq('usuario_id', usuarioId)
      .single();

    if (errSt || !startup) {
      return res.status(404).json({ mensagem: 'Apenas startups podem cadastrar um Plano de Negócio.' });
    }

    const { data: plano, error } = await supabase
      .from('planos_negocio')
      .upsert([{
        startup_id: startup.id,
        proposta_valor,
        publico_alvo,
        modelo_receita,
        canais,
        vantagem_competitiva,
        atualizado_em: new Date().toISOString()
      }], { onConflict: 'startup_id' })
      .select('*')
      .single();

    if (error) throw error;

    return res.status(200).json({
      mensagem: 'Plano de Negócio salvo com sucesso.',
      data: plano
    });
  } catch (err) {
    return res.status(500).json({ mensagem: 'Erro ao salvar Plano de Negócio', erro: err.message });
  }
}

export async function obterPlanoNegocio(req, res) {
  try {
    const { startup_id } = req.params;

    const { data: startup, error: erroStartup } = await supabase
      .from('startups')
      .select('id, usuario_id')
      .eq('id', startup_id)
      .maybeSingle();
    if (erroStartup) throw erroStartup;
    if (!startup) {
      return res.status(404).json({ mensagem: 'Plano de Negócio não encontrado.' });
    }
    if (req.usuario.tipo !== 'admin' && startup.usuario_id !== req.usuario.id) {
      return res.status(403).json({ mensagem: 'Você não tem permissão para acessar este plano de negócio.' });
    }

    const { data, error } = await supabase
      .from('planos_negocio')
      .select('*')
      .eq('startup_id', startup_id)
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      return res.status(404).json({ mensagem: 'Plano de Negócio ainda não cadastrado para esta startup.' });
    }

    return res.status(200).json(data);
  } catch (err) {
    console.error('Erro ao buscar Plano de Negócio:', err);
    return res.status(500).json({ mensagem: 'Erro ao buscar Plano de Negócio.' });
  }
}