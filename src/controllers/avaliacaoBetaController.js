import { supabase } from '../config/supabase.js';

export async function enviarAvaliacaoBeta(req, res) {
  try {
    const usuarioId = req.usuario.id;
    const { nota_usabilidade, nota_utilidade, comentarios } = req.body;

    const notaUsabilidade = Number(nota_usabilidade);
    const notaUtilidade = Number(nota_utilidade);
    if (
      !Number.isInteger(notaUsabilidade) ||
      !Number.isInteger(notaUtilidade) ||
      notaUsabilidade < 1 ||
      notaUsabilidade > 5 ||
      notaUtilidade < 1 ||
      notaUtilidade > 5
    ) {
      return res.status(400).json({ mensagem: 'Notas de usabilidade e utilidade (1 a 5) são obrigatórias.' });
    }
    if (comentarios != null && (typeof comentarios !== 'string' || comentarios.length > 2000)) {
      return res.status(400).json({ mensagem: 'O comentário deve ter até 2000 caracteres.' });
    }

    const { data, error } = await supabase
      .from('avaliacoes_beta')
      .insert([{
        usuario_id: usuarioId,
        nota_usabilidade: notaUsabilidade,
        nota_utilidade: notaUtilidade,
        comentarios: comentarios || null
      }])
      .select('*')
      .single();

    if (error) throw error;

    return res.status(201).json({
      mensagem: 'Obrigado pelo seu feedback!',
      data
    });
  } catch (err) {
    console.error('Erro ao enviar avaliação beta:', err);
    return res.status(500).json({ mensagem: 'Erro ao enviar avaliação beta.' });
  }
}

export async function listarAvaliacoesBeta(req, res) {
  try {
    const { data, error } = await supabase
      .from('avaliacoes_beta')
      .select('*, usuarios(nome, tipo)')
      .order('criado_em', { ascending: false });

    if (error) throw error;

    return res.status(200).json(data || []);
  } catch (err) {
    console.error('Erro ao listar avaliações beta:', err);
    return res.status(500).json({ mensagem: 'Erro ao listar avaliações beta.' });
  }
}