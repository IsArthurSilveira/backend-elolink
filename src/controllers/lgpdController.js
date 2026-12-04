import { supabase } from '../config/supabase.js';

export async function registrarConsentimento(req, res) {
  try {
    const usuarioId = req.usuario.id;
    const {
      tipo_consentimento,
      versao_termo,
      aceito
    } = req.body;

    if (
      typeof tipo_consentimento !== 'string' ||
      !tipo_consentimento.trim() ||
      typeof versao_termo !== 'string' ||
      !versao_termo.trim() ||
      typeof aceito !== 'boolean'
    ) {
      return res.status(400).json({ mensagem: 'Tipo, versão do termo e decisão de consentimento são obrigatórios.' });
    }

    const { data, error } = await supabase
      .from('consentimentos_lgpd')
      .insert([{
        usuario_id: usuarioId,
        tipo_consentimento,
        versao_termo,
        aceito,
        data_aceite: new Date().toISOString()
      }])
      .select('*')
      .single();

    if (error) throw error;

    return res.status(201).json({
      mensagem: 'Consentimento LGPD registrado para fins de auditoria.',
      data
    });
  } catch (err) {
    return res.status(500).json({ mensagem: 'Erro ao registrar consentimento LGPD', erro: err.message });
  }
}

export async function consultarHistoricoConsentimento(req, res) {
  try {
    const usuarioId = req.usuario.id;

    const { data, error } = await supabase
      .from('consentimentos_lgpd')
      .select('*')
      .eq('usuario_id', usuarioId)
      .order('data_aceite', { ascending: false });

    if (error) throw error;

    return res.status(200).json(data || []);
  } catch (err) {
    return res.status(500).json({ mensagem: 'Erro ao consultar histórico LGPD', erro: err.message });
  }
}