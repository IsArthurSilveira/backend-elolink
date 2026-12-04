import { supabase } from '../config/supabase.js';

async function obterPerfilDoUsuario(usuario) {
  const tabela = usuario.tipo === 'startup' ? 'startups' : 'investidores';
  const { data, error } = await supabase
    .from(tabela)
    .select('id')
    .eq('usuario_id', usuario.id)
    .maybeSingle();

  if (error) throw error;
  return data;
}

async function obterConversasAutorizadas(usuario, conversaId) {
  const perfil = await obterPerfilDoUsuario(usuario);
  if (!perfil) return [];

  const coluna = usuario.tipo === 'startup' ? 'startup_id' : 'investidor_id';
  const { data: matches, error: erroMatches } = await supabase
    .from('matches')
    .select('id')
    .eq(coluna, perfil.id)
    .eq('status', 'ativo');

  if (erroMatches) throw erroMatches;
  const matchIds = (matches || []).map((match) => match.id);
  if (matchIds.length === 0) return [];

  let query = supabase
    .from('conversas')
    .select('id, match_id, status')
    .in('match_id', matchIds)
    .eq('status', 'ativa');

  if (conversaId) query = query.eq('id', conversaId);

  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

export async function listarConversas(req, res) {
  try {
    const conversas = await obterConversasAutorizadas(req.usuario);
    if (conversas.length === 0) return res.status(200).json([]);

    const conversationIds = conversas.map((conversation) => conversation.id);
    const matchIds = [...new Set(conversas.map((conversation) => conversation.match_id))];
    const [{ data: matches, error: erroMatches }, { data: mensagens, error: erroMensagens }] = await Promise.all([
      supabase
        .from('matches')
        .select(`
          id,
          criado_em,
          startups (
            id,
            usuario_id,
            nome_fantasia,
            estagio,
            cidade,
            uf,
            descricao,
            usuarios (nome)
          ),
          investidores (
            id,
            usuario_id,
            tipo_investidor,
            tese_investimento,
            faixa_minima,
            faixa_maxima,
            cidade,
            uf,
            usuarios (nome)
          )
        `)
        .in('id', matchIds),
      supabase
        .from('mensagens')
        .select('id, conversa_id, remetente_id, conteudo, enviada_em')
        .in('conversa_id', conversationIds)
        .order('enviada_em', { ascending: true })
    ]);

    if (erroMatches) throw erroMatches;
    if (erroMensagens) throw erroMensagens;

    const matchesById = new Map((matches || []).map((match) => [match.id, match]));
    const messagesByConversation = new Map();
    (mensagens || []).forEach((message) => {
      const messages = messagesByConversation.get(message.conversa_id) || [];
      messages.push({
        id: message.id,
        sender_id: message.remetente_id,
        content: message.conteudo,
        sent_at: message.enviada_em
      });
      messagesByConversation.set(message.conversa_id, messages);
    });

    const threads = conversas.map((conversation) => {
      const match = matchesById.get(conversation.match_id);
      const startup = match?.startups;
      const investor = match?.investidores;
      const participant = req.usuario.tipo === 'startup' ? investor : startup;
      const participantUser = req.usuario.tipo === 'startup'
        ? investor?.usuarios
        : startup?.usuarios;

      return {
        id: conversation.id,
        match_id: conversation.match_id,
        match_date: match?.criado_em || null,
        participant: {
          id: participant?.usuario_id,
          profile_id: participant?.id,
          role: req.usuario.tipo === 'startup' ? 'investor' : 'startup',
          name: participantUser?.nome || participant?.nome_fantasia || participant?.tipo_investidor || 'Membro EloLink',
          company_name: participant?.nome_fantasia || null,
          fund_name: participant?.tipo_investidor || null,
          location: participant?.cidade
            ? `${participant.cidade}${participant.uf ? ` - ${participant.uf}` : ''}`
            : '',
          bio: participant?.descricao || participant?.tese_investimento || ''
        },
        messages: messagesByConversation.get(conversation.id) || []
      };
    });

    return res.status(200).json(threads);
  } catch (err) {
    console.error('Erro ao listar conversas:', err);
    return res.status(500).json({ mensagem: 'Erro ao listar conversas.' });
  }
}

export async function obterConversas(req, res) {
  try {
    const { conversa_id } = req.query;
    if (conversa_id != null && typeof conversa_id !== 'string') {
      return res.status(400).json({ mensagem: 'conversa_id inválido.' });
    }
    if (
      typeof conversa_id === 'string' &&
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(conversa_id)
    ) {
      return res.status(400).json({ mensagem: 'conversa_id inválido.' });
    }

    const conversas = await obterConversasAutorizadas(req.usuario, conversa_id);
    if (conversa_id && conversas.length === 0) {
      return res.status(404).json({ mensagem: 'Conversa não encontrada.' });
    }

    if (!conversa_id && conversas.length === 0) {
      return res.status(200).json([]);
    }

    let query = supabase
      .from('mensagens')
      .select('id, conversa_id, remetente_id, conteudo, lida_em, enviada_em')
      .in('conversa_id', conversas.map((conversa) => conversa.id))
      .order('enviada_em', { ascending: true });

    const { data, error } = await query;

    if (error) throw error;

    const mensagensFormatadas = (data || []).map((m) => ({
      ...m,
      texto: m.conteudo
    }));

    return res.status(200).json(mensagensFormatadas);
  } catch (err) {
    console.error('Erro ao buscar mensagens:', err);
    return res.status(500).json({ mensagem: 'Erro ao buscar mensagens.' });
  }
}

export async function enviarMensagem(req, res) {
  try {
    const { texto, conteudo, conversa_id } = req.body;
    const conteudoFinal = typeof conteudo === 'string' ? conteudo : texto;

    if (typeof conversa_id !== 'string' || typeof conteudoFinal !== 'string' || !conteudoFinal.trim()) {
      return res.status(400).json({ mensagem: 'conversa_id e conteúdo da mensagem são obrigatórios.' });
    }
    if (conteudoFinal.length > 5000) {
      return res.status(400).json({ mensagem: 'A mensagem não pode exceder 5000 caracteres.' });
    }
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(conversa_id)) {
      return res.status(400).json({ mensagem: 'conversa_id inválido.' });
    }

    const conversas = await obterConversasAutorizadas(req.usuario, conversa_id);
    const conversa = conversas[0];
    if (!conversa || conversa.status !== 'ativa') {
      return res.status(404).json({ mensagem: 'Conversa ativa não encontrada.' });
    }

    const { data: novaMensagem, error } = await supabase
      .from('mensagens')
      .insert([{
        conversa_id,
        remetente_id: req.usuario.id,
        conteudo: conteudoFinal.trim()
      }])
      .select('id, conversa_id, remetente_id, conteudo, lida_em, enviada_em')
      .single();

    if (error) throw error;

    return res.status(201).json({
      mensagem: 'Enviada',
      data: {
        ...novaMensagem,
        texto: novaMensagem.conteudo
      }
    });
  } catch (err) {
    console.error('Erro ao enviar mensagem:', err);
    return res.status(500).json({ mensagem: 'Erro ao enviar mensagem.' });
  }
}