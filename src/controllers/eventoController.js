import { supabase } from '../config/supabase.js';

export async function obterEventos(req, res) {
  try {
    const [{ data, error }, { data: participacoes, error: erroParticipacoes }] = await Promise.all([
      supabase
      .from('eventos')
      .select('*')
      .order('data_evento', { ascending: true }),
      supabase
        .from('evento_participantes')
        .select('evento_id, usuario_id')
    ]);

    if (error) throw error;
    if (erroParticipacoes) throw erroParticipacoes;

    const counts = new Map();
    const registeredEvents = new Set();
    (participacoes || []).forEach((item) => {
      const eventId = String(item.evento_id);
      counts.set(eventId, (counts.get(eventId) || 0) + 1);
      if (req.usuario?.id && item.usuario_id === req.usuario.id) {
        registeredEvents.add(eventId);
      }
    });

    return res.status(200).json((data || []).map((evento) => ({
      ...evento,
      rsvps_count: counts.get(String(evento.id)) || 0,
      is_user_registered: registeredEvents.has(String(evento.id))
    })));
  } catch (err) {
    return res.status(500).json({ mensagem: 'Erro ao buscar eventos', erro: err.message });
  }
}

export async function registrarParticipacao(req, res) {
  try {
    const { id: eventoId } = req.params;
    const { data: evento, error: erroEvento } = await supabase
      .from('eventos')
      .select('id')
      .eq('id', eventoId)
      .maybeSingle();

    if (erroEvento) throw erroEvento;
    if (!evento) return res.status(404).json({ mensagem: 'Evento não encontrado.' });

    const { data: existente, error: erroBusca } = await supabase
      .from('evento_participantes')
      .select('id')
      .eq('evento_id', eventoId)
      .eq('usuario_id', req.usuario.id)
      .maybeSingle();
    if (erroBusca) throw erroBusca;
    if (existente) return res.status(200).json({ registrado: true });

    const { error } = await supabase
      .from('evento_participantes')
      .insert([{ evento_id: eventoId, usuario_id: req.usuario.id, status_presenca: 'confirmado' }]);
    if (error) throw error;

    return res.status(201).json({ registrado: true });
  } catch (err) {
    if (err?.code === '23505') {
      return res.status(200).json({ registrado: true });
    }
    console.error('Erro ao registrar presença no evento:', err);
    return res.status(500).json({ mensagem: 'Erro ao registrar presença no evento.' });
  }
}

export async function cancelarParticipacao(req, res) {
  try {
    const { id: eventoId } = req.params;
    const { error } = await supabase
      .from('evento_participantes')
      .delete()
      .eq('evento_id', eventoId)
      .eq('usuario_id', req.usuario.id);

    if (error) throw error;
    return res.status(200).json({ registrado: false });
  } catch (err) {
    console.error('Erro ao cancelar presença no evento:', err);
    return res.status(500).json({ mensagem: 'Erro ao cancelar presença no evento.' });
  }
}

export async function criarEvento(req, res) {
  try {
    const { titulo, descricao, data_evento, localizacao, organizador } = req.body;

    if (!titulo || !descricao) {
      return res.status(400).json({ mensagem: 'Título e descrição são obrigatórios' });
    }

    const { data: novoEvento, error } = await supabase
      .from('eventos')
      .insert([{
        titulo,
        descricao,
        data_evento: data_evento || new Date().toISOString(),
        localizacao: localizacao || 'Porto Digital',
        organizador: organizador || 'EloLink'
      }])
      .select('*')
      .single();

    if (error) throw error;

    return res.status(201).json({
      mensagem: 'Evento/Edital criado com sucesso',
      data: novoEvento
    });
  } catch (err) {
    return res.status(500).json({ mensagem: 'Erro ao criar evento', erro: err.message });
  }
}

export async function deletarEvento(req, res) {
  try {
    const { id } = req.params;

    const { data, error } = await supabase
      .from('eventos')
      .delete()
      .eq('id', id)
      .select('id');

    if (error) throw error;

    if (!data || data.length === 0) {
      return res.status(404).json({ mensagem: 'Evento não encontrado' });
    }

    return res.status(200).json({ mensagem: 'Evento removido com sucesso' });
  } catch (err) {
    return res.status(500).json({ mensagem: 'Erro ao remover evento', erro: err.message });
  }
}