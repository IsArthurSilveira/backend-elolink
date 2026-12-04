import { supabase } from '../config/supabase.js';

export async function deletarUsuarioGeral(req, res) {
  try {
    const { id } = req.params;

    if (req.usuario.tipo !== 'admin' && req.usuario.id !== id) {
      return res.status(403).json({ mensagem: 'Você não pode remover outra conta.' });
    }

    // Verifica se o usuário existe
    const { data: usuario, error: erroBusca } = await supabase
      .from('usuarios')
      .select('id')
      .eq('id', id)
      .maybeSingle();

    if (erroBusca) throw erroBusca;

    if (!usuario) {
      return res.status(404).json({ mensagem: 'Usuário não encontrado.' });
    }

    // Limpa registros diretamente vinculados ao usuario_id 
    const cleanupResults = await Promise.all([
      supabase.from('consentimentos_lgpd').delete().eq('usuario_id', id),
      supabase.from('avaliacoes_beta').delete().eq('usuario_id', id),
      supabase.from('evento_participantes').delete().eq('usuario_id', id),
      supabase.from('mensagens').delete().eq('remetente_id', id),
      supabase.from('startups').delete().eq('usuario_id', id),
      supabase.from('investidores').delete().eq('usuario_id', id)
    ]);
    const cleanupError = cleanupResults.find((result) => result.error)?.error;
    if (cleanupError) throw cleanupError;

    const { error: erroDelete } = await supabase
      .from('usuarios')
      .delete()
      .eq('id', id);

    if (erroDelete) throw erroDelete;

    return res.status(200).json({
      mensagem: `Perfil e dados vinculados ao ID ${id} foram removidos com sucesso do sistema.`
    });
  } catch (err) {
    return res.status(500).json({ mensagem: 'Erro ao remover usuário', erro: err.message });
  }
}